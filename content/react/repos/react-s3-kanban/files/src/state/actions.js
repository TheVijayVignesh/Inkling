// Action creators: the only place that knows the shape of an action.
export const addCard = (columnId, title) => ({ type: 'card/added', columnId, title });

export const moveCard = (cardId, toColumnId, toIndex) => ({ type: 'card/moved', cardId, toColumnId, toIndex });

export const deleteCard = (cardId) => ({ type: 'card/deleted', cardId });

export const clearColumn = (columnId) => ({ type: 'column/cleared', columnId });

export const changeFilter = (text) => ({ type: 'filter/changed', text });
