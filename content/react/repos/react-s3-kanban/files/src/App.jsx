import Board from './components/Board';
import FilterBar from './components/FilterBar';
import Summary from './components/Summary';
import { BoardProvider } from './state/BoardContext';

export default function App({ initial }) {
  return (
    <BoardProvider initial={initial}>
      <h1>Release board</h1>
      <FilterBar />
      <Board />
      <Summary />
    </BoardProvider>
  );
}
