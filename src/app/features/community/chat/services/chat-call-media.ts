/**
 * Media settings for Messages calls, kept apart from ChatCallService so they
 * can be tested without Firebase.
 */

export type CallMediaType = 'voice' | 'video';

/**
 * Microphone (and camera) settings. Echo cancellation, noise suppression and
 * automatic gain are asked for explicitly: browsers usually turn them on for
 * `audio: true`, but not every phone browser or app web view does.
 */
export function callMediaConstraints(type: CallMediaType): MediaStreamConstraints {
  return {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    video: type === 'video',
  };
}

/** The part of an <audio> or <video> element that attachCallStream uses. */
export interface CallMediaElement {
  muted: boolean;
  srcObject: MediaProvider | null;
  play(): Promise<void>;
}

/**
 * Plays a call stream in a media element.
 *
 * `muted` is set as a property on every call. A `muted` attribute in an
 * Angular template does not mute: Angular adds it with setAttribute after
 * creating the element, and browsers only read the attribute when the HTML
 * parser creates the element. An unmuted own-camera preview plays your own
 * microphone through the speaker (echo), and an unmuted remote video plays
 * the other person's voice a second time.
 */
export function attachCallStream(
  element: CallMediaElement | undefined,
  stream: MediaStream | null,
  muted: boolean,
): void {
  if (!element) return;
  element.muted = muted;
  if (element.srcObject === stream) return;
  element.srcObject = stream;
  if (stream) {
    void element.play().catch(() => {
      // The browser may wait for a click before playing sound.
    });
  }
}
