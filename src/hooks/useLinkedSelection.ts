import { useCallback, useEffect, useRef, useState } from 'react';

type LinkMessage = { type: 'hello' } | { type: 'select', channelId: string };

/** The link ID is part of the URL, so that windows stay linked after a reload or as a bookmark */
export function getLinkId(): string {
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

/** ID of the selected channel, shared by all windows of this browser with the same link ID */
export function useLinkedSelection(): [string, (channelId: string) => void] {
  const [selectedChannel, setSelectedChannel] = useState('');
  const current = useRef('');
  const link = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const channel = new BroadcastChannel(`clui-${getLinkId()}`);
    link.current = channel;
    channel.onmessage = ({ data }: MessageEvent<LinkMessage>) => {
      if (data.type === 'select') {
        current.current = data.channelId;
        setSelectedChannel(data.channelId);
      } else if (current.current) {
        channel.postMessage({ type: 'select', channelId: current.current });
      }
    };
    // a new window asks the others for the current selection
    channel.postMessage({ type: 'hello' });
    return () => channel.close();
  }, []);

  const selectChannel = useCallback((channelId: string) => {
    current.current = channelId;
    setSelectedChannel(channelId);
    link.current?.postMessage({ type: 'select', channelId });
  }, []);

  return [selectedChannel, selectChannel];
}
