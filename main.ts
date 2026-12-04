/**
 * make.fun · news-image-20261203 · the entry's program.
 *
 * The picture beside this file is a front page of Thursday 3 December 2026: one date masthead,
 * one lead story and four cards for the day's other big stories, then a strip of four briefs.
 * This program publishes it: it reads entry.png, proves the bytes are a whole, well-formed PNG
 * inside the gate's limits and are the very bytes the entry was built from (one pinned sha256),
 * then writes them unchanged to the output directory.
 *
 * Nothing here reaches the network, reads the clock or uses a random source, so two runs write
 * the same bytes. The copy is byte-for-byte, so the judge sees exactly the picture in this repo.
 *
 *   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts     # outside the grader's container
 */

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The picture this entry ships, and the digest it must still have when the program runs. */
const PICTURE = fileURLToPath(new URL('./entry.png', import.meta.url));
const EXPECTED_SHA256 = '6260f51570970d59a52e5176dac6da3629e8615f8689e02258f6dde038de9be1';

/** The gate's limits for this competition (reference/gate.json). */
const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Every problem found, one line each; the program prints them and exits non-zero. */
const problems: string[] = [];

function fail(message: string): void {
  problems.push(message);
}

/* ------------------------------------------------------------------ CRC-32 (PNG chunks) */

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

/** The PNG CRC of `bytes`, over a chunk's type and data, as the format defines it. */
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/* ------------------------------------------------------------------ PNG structure */

type Chunk = { type: string; length: number; data: Uint8Array };

const be32 = (b: Uint8Array, at: number): number =>
  ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;

/**
 * The file's chunks in order, after the signature, with every chunk's CRC checked and the file
 * ending exactly at IEND. A file this function refuses is not a whole PNG.
 */
function readChunks(png: Uint8Array): Chunk[] {
  if (png.length < PNG_SIGNATURE.length) throw new Error('the file is shorter than a PNG signature');
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (png[i] !== PNG_SIGNATURE[i]) throw new Error('the file does not begin with the PNG signature');
  }

  const chunks: Chunk[] = [];
  let at = PNG_SIGNATURE.length;
  while (at < png.length) {
    if (at + 12 > png.length) throw new Error(`a chunk header at byte ${at} runs past the end of the file`);
    const length = be32(png, at);
    const type = String.fromCharCode(png[at + 4]!, png[at + 5]!, png[at + 6]!, png[at + 7]!);
    if (at + 12 + length > png.length) throw new Error(`chunk ${type} at byte ${at} runs past the end of the file`);

    const body = png.subarray(at + 4, at + 8 + length);
    const stored = be32(png, at + 8 + length);
    const computed = crc32(body);
    if (stored !== computed) {
      throw new Error(`chunk ${type} at byte ${at} fails its checksum (stored ${stored}, computed ${computed})`);
    }

    chunks.push({ type, length, data: png.subarray(at + 8, at + 8 + length) });
    at += 12 + length;
    if (type === 'IEND') break;
  }

  const last = chunks[chunks.length - 1];
  if (last === undefined || last.type !== 'IEND') throw new Error('the file has no IEND chunk');
  return chunks;
}

type Header = { width: number; height: number; bitDepth: number; colorType: number; interlaced: boolean };

/** The picture's size and pixel format, from the IHDR chunk every PNG must open with. */
function readHeader(chunks: Chunk[]): Header {
  const first = chunks[0];
  if (first === undefined || first.type !== 'IHDR' || first.length !== 13) {
    throw new Error('the first chunk is not a 13-byte IHDR');
  }
  const d = first.data;
  return {
    width: be32(d, 0),
    height: be32(d, 4),
    bitDepth: d[8]!,
    colorType: d[9]!,
    interlaced: d[12] !== 0,
  };
}

/* ------------------------------------------------------------------ the run */

const bytes = readFileSync(PICTURE);
const png = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);

let header: Header | null = null;
try {
  const chunks = readChunks(png);
  header = readHeader(chunks);
  if (!chunks.some((chunk) => chunk.type === 'IDAT')) fail('the file holds no image data (no IDAT chunk)');
} catch (error) {
  fail(`not a whole PNG: ${(error as Error).message}`);
}

if (png.length > MAX_BYTES) fail(`the picture is ${png.length} bytes, over the gate's ${MAX_BYTES}`);
if (header !== null) {
  const { width, height } = header;
  if (width < 1 || height < 1) fail(`the picture is ${width}x${height} pixels`);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    fail(`the picture is ${width}x${height} pixels, over the gate's ${MAX_SIDE}x${MAX_SIDE}`);
  }
}

const digest = createHash('sha256').update(png).digest('hex');
if (digest !== EXPECTED_SHA256) {
  fail(`entry.png is sha256 ${digest}, not the picture this entry was built from (${EXPECTED_SHA256})`);
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(OUT_DIR, { recursive: true });
  const target = join(OUT_DIR, 'entry.png');
  writeFileSync(target, png);

  // What the run published is what the judge reads, so read it back and hold it to the same digest:
  // a short write or a filesystem that mangles the bytes is a failed run, not a silently different entry.
  const written = createHash('sha256').update(readFileSync(target)).digest('hex');
  if (written !== digest) {
    console.error(`main.ts: ${target} holds sha256 ${written}, not the bytes this run wrote (${digest})`);
    process.exitCode = 1;
  } else {
    const size = header === null ? 'unknown size' : `${header.width}x${header.height}`;
    console.log(`main.ts: wrote ${target} (${size}, ${png.length} bytes, sha256 ${digest.slice(0, 12)}…)`);
  }
}
