import { canAccept } from './selectors';

const insertAt = (list, index, item) => [...list.slice(0, index), item, ...list.slice(index)];

export function boardReducer(state, action) {
  switch (action.type) {
    case 'card/added': {
      const { columnId } = action;
      const title = action.title.trim();
      if (title === '' || !canAccept(state, columnId)) return state;
      const id = `c${state.nextId}`;
      const column = state.columns[columnId];
      return {
        ...state,
        nextId: state.nextId + 1,
        cards: { ...state.cards, [id]: { id, title, columnId } },
        columns: { ...state.columns, [columnId]: { ...column, cardIds: [...column.cardIds, id] } },
      };
    }

    case 'card/moved': {
      const { cardId, toColumnId, toIndex } = action;
      const card = state.cards[cardId];
      if (!canAccept(state, toColumnId)) return state;
      const from = state.columns[card.columnId];
      const remaining = from.cardIds.filter((id) => id !== cardId);
      const target = card.columnId === toColumnId ? remaining : state.columns[toColumnId].cardIds;
      const index = Math.max(0, Math.min(toIndex, target.length));
      return {
        ...state,
        cards: { ...state.cards, [cardId]: { ...card, columnId: toColumnId } },
        columns: {
          ...state.columns,
          [from.id]: { ...from, cardIds: remaining },
          [toColumnId]: { ...state.columns[toColumnId], cardIds: insertAt(target, index, cardId) },
        },
      };
    }

    case 'card/deleted': {
      const card = state.cards[action.cardId];
      const { [card.id]: removed, ...cards } = state.cards;
      const column = state.columns[card.columnId];
      return {
        ...state,
        cards,
        columns: { ...state.columns, [column.id]: { ...column, cardIds: column.cardIds.filter((id) => id !== card.id) } },
      };
    }

    case 'column/cleared': {
      const column = state.columns[action.columnId];
      const cards = { ...state.cards };
      for (const id of column.cardIds) delete cards[id];
      return { ...state, cards, columns: { ...state.columns, [column.id]: { ...column, cardIds: [] } } };
    }

    case 'filter/changed':
      return { ...state, filter: action.text };

    default:
      throw new Error(`Unknown board action: ${action.type}`);
  }
}
