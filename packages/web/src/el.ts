/** An element with an id, unless it is empty, and its children. */
export function el(tag: string, id: string, ...children: (Node | string)[]): HTMLElement {
  const node = document.createElement(tag);
  if (id) node.id = id;
  node.append(...children);
  return node;
}
