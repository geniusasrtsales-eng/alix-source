import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { musicCatalog } from '../worker-deployed/public/assets/alix-studio-music-cc0-20261223.mjs';

const newIds = ['where-im-high', 'happy-sadie', 'its-spooky', 'eyes-vibrating', 'soft-as-a-dry-pillow', 'vroom-vroom-heart-heart'];

test('post and Story clients use a consistent catalogue that the API can resolve', () => {
  const api = fs.readFileSync('worker-source/index.js', 'utf8');
  const start = api.indexOf('var MUSIC_TRACKS = [');
  const end = api.indexOf('function musicTrackById', start);
  assert.ok(start >= 0 && end > start);
  const serverTracks = JSON.parse(JSON.stringify(runInNewContext(api.slice(start, end) + '\nMUSIC_TRACKS')));
  assert.deepEqual(serverTracks, musicCatalog);
  assert.equal(new Set(musicCatalog.map(track => track.id)).size, musicCatalog.length);
  assert.ok(newIds.every(id => musicCatalog.some(track => track.id === id)));
  const entry = fs.readFileSync('worker-deployed/public/assets/index-ALIX-music-20261223.js', 'utf8');
  const editor = fs.readFileSync('worker-deployed/public/assets/alix-story-editor-sections-music-20261223.mjs', 'utf8');
  const studio = fs.readFileSync('worker-deployed/public/assets/alix-create-music-20261223.js', 'utf8');
  for (const client of [entry, editor, studio]) assert.match(client, /alix-studio-music-cc0-20261223\.mjs/);
  const storyStart = entry.indexOf('function musicFromCaption(');
  const storyEnd = entry.indexOf('const alixStoryTools', storyStart);
  assert.ok(storyStart >= 0 && storyEnd > storyStart);
  const resolveStory = runInNewContext(entry.slice(storyStart, storyEnd) + '\nmusicFromCaption', { Gw: musicCatalog });
  for (const id of newIds) {
    assert.equal(resolveStory('Caption\u200B\u200Bmus:' + id + '\u200B\u200B').src, '/music/' + id + '.mp3');
  }
  assert.equal(resolveStory('Caption\u200B\u200Bmus:missing\u200B\u200B'), null);
});

test('new tracks are playable MP3 files with the declared durations and CC0 provenance', () => {
  for (const id of newIds) {
    const track = musicCatalog.find(item => item.id === id);
    assert.equal(track.license.url, 'https://creativecommons.org/publicdomain/zero/1.0/');
    assert.equal(track.sourceUrl, 'https://loyaltyfreakmusic.com/music/chill-for-real/');
    const path = 'worker-deployed/public' + track.src;
    const data = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_name,codec_type', '-of', 'json', path], { encoding: 'utf8' }));
    assert.ok(data.streams.some(stream => stream.codec_type === 'audio' && stream.codec_name === 'mp3'), id);
    assert.ok(Math.abs(Number(data.format.duration) - track.durationSeconds) < 1, id);
  }
});
