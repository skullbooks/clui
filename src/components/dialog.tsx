import { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Button from './button';

/** Window above the controls. A tap outside closes it. */
function Dialog({ title, children, closeText = 'Close', onBack, onClose }: { title: string, closeText?: string, onBack?: () => void, children: ReactNode, onClose: () => void }) {
  return createPortal(
    <div className='overlay' onPointerUp={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className='panel dialog' role='dialog' aria-label={title}>
        <header>
          {onBack && <Button onPress={onBack}>Back</Button>}
          <strong>{title}</strong>
          <Button onPress={onClose}>{closeText}</Button>
        </header>
        {children}
      </section>
    </div>,
    document.body
  );
}

export default Dialog;
