// The board is normalised: cards by id, columns by id, and each column lists its card ids in order.
export const initialBoard = {
  nextId: 8,
  filter: '',
  columnOrder: ['todo', 'doing', 'done'],
  columns: {
    todo: { id: 'todo', title: 'To do', limit: null, cardIds: ['c1', 'c2', 'c3'] },
    doing: { id: 'doing', title: 'Doing', limit: 3, cardIds: ['c4', 'c5', 'c6'] },
    done: { id: 'done', title: 'Done', limit: null, clearable: true, cardIds: ['c7'] },
  },
  cards: {
    c1: { id: 'c1', title: 'Draft release notes', columnId: 'todo' },
    c2: { id: 'c2', title: 'Update screenshots', columnId: 'todo' },
    c3: { id: 'c3', title: 'Triage new issues', columnId: 'todo' },
    c4: { id: 'c4', title: 'Fix login redirect', columnId: 'doing' },
    c5: { id: 'c5', title: 'Review pull requests', columnId: 'doing' },
    c6: { id: 'c6', title: 'Upgrade the build', columnId: 'doing' },
    c7: { id: 'c7', title: 'Set up CI', columnId: 'done' },
  },
};
