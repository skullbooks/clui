/** The mixer sends something about 30 times per second */
export const SILENCE_TIMEOUT = 3000;

const VALUE_MESSAGE = /^3:::SET[DS]\^/;

/**
 * WebSocket that also closes when nothing arrives any more. With a pulled network cable, a normal WebSocket
 * stays open for minutes, and the controls would seem to work. The library reconnects after the close event.
 *
 * It implements what `webSocket()` of RxJS uses.
 */
export class WatchdogWebSocket {
  onopen: ((e: Event) => void) | null = null;
  onclose: ((e: CloseEvent) => void) | null = null;
  onerror: ((e: Event) => void) | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;

  private readonly socket: WebSocket;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private isOpening = false;

  constructor(url: string, protocols?: string | string[]) {
    this.socket = new WebSocket(url, protocols);
    this.restartTimer();
    this.socket.onopen = e => {
      this.restartTimer();
      this.isOpening = true;
      this.onopen?.(e);
      this.isOpening = false;
    };
    this.socket.onmessage = e => {
      this.restartTimer();
      this.onmessage?.(e);
    };
    this.socket.onerror = e => this.onerror?.(e);
    this.socket.onclose = e => {
      clearTimeout(this.timer);
      this.onclose?.(e);
    };
  }

  get readyState() { return this.socket.readyState; }

  send(data: string) {
    // RxJS keeps what was sent while offline. A fader must not jump minutes later, so forget those values.
    if (this.isOpening && VALUE_MESSAGE.test(data)) return;
    this.socket.send(data);
  }

  close(code?: number, reason?: string) {
    this.socket.close(code, reason);
  }

  private restartTimer() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      const { socket } = this;
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
      socket.close();
      this.onclose?.(new CloseEvent('close', { wasClean: false, code: 1006, reason: 'no messages' }));
    }, SILENCE_TIMEOUT);
  }
}
