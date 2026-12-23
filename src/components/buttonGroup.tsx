import Button from './button';

/** Column of buttons with a title. With `value` it works like a switch, one button is lit. */
function ButtonGroup<T extends string>({ title, items, value, onPress }: {
  title: string,
  items: { key: T, text: string, label?: string }[],
  value?: T,
  onPress: (key: T) => void
}) {
  return (
    <div className='button-group' role='group' aria-label={title}>
      <div className='button-group-title'>{title}</div>
      {items.map(({ key, text, label }) =>
        <Button key={key} label={label} lit={value === undefined ? undefined : value === key} onPress={() => onPress(key)}>{text}</Button>)}
    </div>
  );
}

export default ButtonGroup;
