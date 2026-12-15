import { describe, expect, it, vi } from 'vitest';

import {
  attachCallStream,
  callMediaConstraints,
  type CallMediaElement,
} from '../../src/app/features/community/chat/services/chat-call-media';

function fakeElement(muted = false): CallMediaElement & { play: ReturnType<typeof vi.fn> } {
  return { muted, srcObject: null, play: vi.fn(() => Promise.resolve()) };
}

const stream = {} as MediaStream;

describe('callMediaConstraints', () => {
  it('asks for echo cancellation, noise suppression and automatic gain', () => {
    for (const type of ['voice', 'video'] as const) {
      expect(callMediaConstraints(type).audio).toEqual({
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      });
    }
  });

  it('asks for the camera on video calls only', () => {
    expect(callMediaConstraints('voice').video).toBe(false);
    expect(callMediaConstraints('video').video).toBe(true);
  });
});

describe('attachCallStream', () => {
  it('mutes your own camera preview, so you do not hear yourself', () => {
    const local = fakeElement(false);
    attachCallStream(local, stream, true);
    expect(local.muted).toBe(true);
    expect(local.srcObject).toBe(stream);
    expect(local.play).toHaveBeenCalledOnce();
  });

  it('plays their sound through the audio element only', () => {
    const audio = fakeElement(true);
    const video = fakeElement(false);
    attachCallStream(audio, stream, false);
    attachCallStream(video, stream, true);
    expect(audio.muted).toBe(false);
    expect(video.muted).toBe(true);
  });

  it('sets muted even when the stream is already attached', () => {
    const element = fakeElement(false);
    element.srcObject = stream;
    attachCallStream(element, stream, true);
    expect(element.muted).toBe(true);
    expect(element.play).not.toHaveBeenCalled();
  });

  it('does nothing without an element and does not play an empty stream', () => {
    expect(() => attachCallStream(undefined, stream, true)).not.toThrow();
    const element = fakeElement();
    element.srcObject = stream;
    attachCallStream(element, null, false);
    expect(element.srcObject).toBeNull();
    expect(element.play).not.toHaveBeenCalled();
  });
});
