import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { copyText } from '../lib/clipboard';
import { GlassButton } from './ui/Glass';

type Status = 'idle' | 'ok' | 'fail';

/** Shows a short-lived status label and clears its timer on unmount. */
function useStatus(): [Status, (s: Status) => void] {
  const [status, setStatus] = useState<Status>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = (s: Status) => {
    setStatus(s);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus('idle'), 2200);
  };
  return [status, flash];
}

export function CopyButton({ text }: { text: string }) {
  const { t } = useApp();
  const [status, flash] = useStatus();
  const onClick = async () => flash((await copyText(text)) ? 'ok' : 'fail');
  return (
    <GlassButton variant="primary" onClick={onClick}>
      {status === 'ok' ? <Check size={18} /> : <Copy size={18} />}
      <span aria-live="polite">{status === 'ok' ? t.copied : status === 'fail' ? t.copyFailed : t.copy}</span>
    </GlassButton>
  );
}

export function ShareButton({ title, url: target, iconOnly }: { title: string; url?: string; iconOnly?: boolean }) {
  const { t } = useApp();
  const [status, flash] = useStatus();
  const onClick = async () => {
    const url = target ?? window.location.href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return; // user closed the sheet
      }
    }
    flash((await copyText(url)) ? 'ok' : 'fail');
  };
  return (
    <GlassButton onClick={onClick} icon={iconOnly} aria-label={iconOnly ? t.share : undefined}>
      {status === 'ok' ? <Check size={18} /> : <Share2 size={18} />}
      <span aria-live="polite" className={iconOnly ? 'sr-only' : undefined}>
        {status === 'ok' ? t.linkCopied : status === 'fail' ? t.copyFailed : t.share}
      </span>
    </GlassButton>
  );
}
