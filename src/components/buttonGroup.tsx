import Button from './button';

/** Column of buttons with a title. With `value` it works like a switch, one button is lit. */
function ButtonGroup<T extends string>({ title, items, value, onPress }: {
  title: string,
  /** `note` is a small second line, `startsGroup` puts a space before the button */
  items: { key: T, text: string, label?: string, note?: string, startsGroup?: boolean }[],
  value?: T,
  onPress: (key: T) => void
}) {
  return (
    <div className='button-group' role='group' aria-label={title}>
      <div className='button-group-title'>{title}</div>
      {items.map(({ key, text, label, note, startsGroup }) =>
        <Button key={key} label={label} lit={value === undefined ? undefined : value === key} className={`${note ? 'user-key' : ''} ${startsGroup ? 'starts-group' : ''}`}
          onPress={() => onPress(key)}>{text}{note && <small>{note}</small>}</Button>)}
    </div>
  );
}

export default ButtonGroup;
