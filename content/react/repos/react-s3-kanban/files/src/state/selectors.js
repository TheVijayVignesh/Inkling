export const countIn = (state, columnId) => state.columns[columnId].cardIds.length;

/** True when the column has no limit or still has room for one more card. */
export function canAccept(state, columnId) {
  const { limit } = state.columns[columnId];
  return limit === null || countIn(state, columnId) < limit;
}

/** The cards of a column, in order, that match the filter text. */
export function visibleCards(state, columnId) {
  const needle = state.filter.trim().toLowerCase();
  return state.columns[columnId].cardIds
    .map((id) => state.cards[id])
    .filter((card) => card.title.toLowerCase().includes(needle));
}

export function totals(state) {
  const perColumn = state.columnOrder.map((id) => ({
    id,
    title: state.columns[id].title,
    count: countIn(state, id),
  }));
  return { total: Object.keys(state.cards).length, perColumn };
}
