import Button from './button';

/** Scrollable list of names, one can be selected */
function List({ title, items, selected, current, getName, onSelect }: {
  title: string,
  items: string[],
  selected: string | null,
  /** marked as active, e.g. the loaded show */
  current?: string,
  /** shown instead of the item, which then gets smaller */
  getName?: (item: string) => string | undefined,
  onSelect: (item: string) => void
}) {
  return (
    <div className='list' role='group' aria-label={title}>
      <div className='picker-title'>{title}</div>
      <div className='list-items'>
        {items.map(item => {
          const name = getName?.(item);
          return (
            <Button key={item} label={name ? `${name} ${item}` : item} lit={item === selected} color='teal' onPress={() => onSelect(item)}>
              <span>{name || item}</span>
              <small>{[name && item, item === current && 'active'].filter(Boolean).join(' · ')}</small>
            </Button>
          );
        })}
        {!items.length && <p>Empty</p>}
      </div>
    </div>
  );
}

export default List;
