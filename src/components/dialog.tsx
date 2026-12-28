import { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Button from './button';

/** Window above the controls. A tap outside closes it. */
function Dialog({ title, children, closeText = 'Close', onClose }: { title: string, closeText?: string, children: ReactNode, onClose: () => void }) {
  return createPortal(
    <div className='overlay' onPointerUp={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className='panel dialog' role='dialog' aria-label={title}>
        <header>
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
