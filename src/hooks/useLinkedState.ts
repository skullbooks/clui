import { useCallback, useEffect, useRef, useState } from 'react';
import { LinkedState } from '../interfaces/states';

type LinkMessage = { type: 'hello' } | { type: 'state', state: LinkedState };

const INITIAL: LinkedState = { selectedChannel: '', lastChannel: '', mode: { type: 'normal' }, isLocked: false };

/** The link ID is part of the URL, so that windows stay linked after a reload or as a bookmark */
function getLinkId(): string {
  const url = new URL(window.location.href);
  let linkId = url.searchParams.get('link');
  if (!linkId) {
    // crypto.randomUUID() is not available on http pages
    linkId = Math.random().toString(36).slice(2, 10);
    url.searchParams.set('link', linkId);
    window.history.replaceState(null, '', url);
  }
  return linkId;
}

/** Open a second window with the channel view, which follows the selection of this window */
export function openChannelWindow() {
  const linkId = getLinkId();
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set('view', 'channel');
  url.searchParams.set('link', linkId);
  window.open(url, `clui-channel-${linkId}`, `popup,width=${window.screen.availWidth},height=${window.screen.availHeight}`);
}

/** Selected channel and mode, shared by all windows of this browser with the same link ID */
export function useLinkedState(): [LinkedState, (change: Partial<Omit<LinkedState, 'lastChannel'>>) => void] {
  const [state, setState] = useState(INITIAL);
  const current = useRef(INITIAL);
  const link = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const channel = new BroadcastChannel(`clui-${getLinkId()}`);
    link.current = channel;
    channel.onmessage = ({ data }: MessageEvent<LinkMessage>) => {
      if (data.type === 'state') {
        current.current = data.state;
        setState(data.state);
      } else if (current.current !== INITIAL) {
        channel.postMessage({ type: 'state', state: current.current });
      }
    };
    // a new window asks the others for the current state
    channel.postMessage({ type: 'hello' });
    return () => channel.close();
  }, []);

  const change = useCallback((changes: Partial<Omit<LinkedState, 'lastChannel'>>) => {
    const next = { ...current.current, ...changes };
    if (!next.selectedChannel.startsWith('f.')) next.lastChannel = next.selectedChannel;
    current.current = next;
    setState(next);
    link.current?.postMessage({ type: 'state', state: next });
  }, []);

  return [state, change];
}
