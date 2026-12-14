import assert from 'node:assert/strict';
import test from 'node:test';
import { video } from '../../src/lib/rendering/video.mjs';

const src = (url, hosts) => video(url, hosts).src;

test('embeds any form of a video link', () => {
  const id = 'https://www.youtube-nocookie.com/embed/AaCMvEXM-HQ';
  for (const url of [
    'https://youtu.be/AaCMvEXM-HQ?si=gDTd62u5rBR2r5Zf',
    'https://www.youtube.com/watch?v=AaCMvEXM-HQ',
    'https://m.youtube.com/shorts/AaCMvEXM-HQ',
    'youtube.com/live/AaCMvEXM-HQ',
  ]) assert.equal(src(url), id, url);
  assert.equal(src('https://youtu.be/AaCMvEXM-HQ?t=1m30s'), id + '?start=90');
  assert.equal(src('https://www.youtube.com/embed/AaCMvEXM-HQ?si=x'), id + '?si=x');
  assert.equal(src('https://www.youtube-nocookie.com/embed/AaCMvEXM-HQ?si=x'), 'https://www.youtube-nocookie.com/embed/AaCMvEXM-HQ?si=x');
  assert.equal(src('https://www.youtube.com/playlist?list=PL1'), 'https://www.youtube-nocookie.com/embed/videoseries?list=PL1');
  assert.equal(src('https://vimeo.com/76979871'), 'https://player.vimeo.com/video/76979871');
  assert.equal(src('https://dai.ly/x8abc'), 'https://www.dailymotion.com/embed/video/x8abc');
});

test('plays video files, frames allowed hosts and links the rest', () => {
  assert.equal(video('https://example.com/a.mp4?x=1').kind, 'file');
  assert.equal(video('/assets/videos/a.webm').kind, 'file');
  assert.equal(video('https://player.example.com/1', ['https://player.example.com']).kind, 'iframe');
  assert.equal(video('https://example.com/watch/1').kind, 'link');
  assert.equal(video('https://www.youtube.com/@channel').kind, 'link');
  assert.throws(() => video('javascript:alert(1)'), /not a link to a video/);
  assert.throws(() => video(''), /not a link to a video/);
});
