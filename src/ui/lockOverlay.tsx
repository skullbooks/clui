import Button from '../components/button';

/** Protects against accidental touches. Levels and meters stay visible. */
function LockOverlay({ onUnlock }: { onUnlock: () => void }) {
  return (
    <div className='overlay locked' role='dialog' aria-label='Locked'>
      <Button hold color='yellow' label='Unlock, hold' onPress={onUnlock}>Locked - hold to unlock</Button>
    </div>
  );
}

export default LockOverlay;
