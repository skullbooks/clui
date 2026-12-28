import Button from './button';

/** Scrollable list of names, one can be selected */
function List({ title, items, selected, current, onSelect }: {
  title: string,
  items: string[],
  selected: string | null,
  /** marked as active, e.g. the loaded show */
  current?: string,
  onSelect: (item: string) => void
}) {
  return (
    <div className='list' role='group' aria-label={title}>
      <div className='picker-title'>{title}</div>
      <div className='list-items'>
        {items.map(item => <Button key={item} label={item} lit={item === selected} color='teal' onPress={() => onSelect(item)}>
          <span>{item}</span>{item === current && <small>active</small>}
        </Button>)}
        {!items.length && <p>Empty</p>}
      </div>
    </div>
  );
}

export default List;
