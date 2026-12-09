export interface CodeLine {
  text: string
  /** True for a line the rule makes unnecessary. */
  isOverreaction?: boolean
}

export const CODE_BEFORE: readonly CodeLine[] = [
  { text: 'function Cart({ items }: CartProps) {' },
  { text: '  const total = useMemo(', isOverreaction: true },
  { text: '    () => sumPrices(items),', isOverreaction: true },
  { text: '    [items],', isOverreaction: true },
  { text: '  )', isOverreaction: true },
  { text: '  const remove = useCallback(', isOverreaction: true },
  { text: '    (id: string) => removeItem(id),', isOverreaction: true },
  { text: '    [],', isOverreaction: true },
  { text: '  )', isOverreaction: true },
  { text: '' },
  { text: '  return (' },
  { text: '    <CartView' },
  { text: '      items={items}' },
  { text: '      total={total}' },
  { text: '      onRemove={remove}' },
  { text: '    />' },
  { text: '  )' },
  { text: '}' },
]

export const CODE_AFTER: readonly CodeLine[] = [
  { text: 'function Cart({ items }: CartProps) {' },
  { text: '  return (' },
  { text: '    <CartView' },
  { text: '      items={items}' },
  { text: '      total={sumPrices(items)}' },
  { text: '      onRemove={removeItem}' },
  { text: '    />' },
  { text: '  )' },
  { text: '}' },
]
