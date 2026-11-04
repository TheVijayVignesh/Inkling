import { createContext, useContext, useReducer } from 'react';
import { boardReducer } from './boardReducer';
import { initialBoard } from './initialBoard';

// Two contexts: the state changes often, dispatch never does, so components that only send actions are not told about state changes.
const BoardStateContext = createContext(null);
const BoardDispatchContext = createContext(null);

export function BoardProvider({ children, initial = initialBoard }) {
  const [state, dispatch] = useReducer(boardReducer, initial);

  return (
    <BoardDispatchContext value={dispatch}>
      <BoardStateContext value={state}>{children}</BoardStateContext>
    </BoardDispatchContext>
  );
}

export function useBoardState() {
  const state = useContext(BoardStateContext);
  if (state === null) throw new Error('useBoardState must be used inside <BoardProvider>');
  return state;
}

export function useBoardDispatch() {
  const dispatch = useContext(BoardDispatchContext);
  if (dispatch === null) throw new Error('useBoardDispatch must be used inside <BoardProvider>');
  return dispatch;
}
