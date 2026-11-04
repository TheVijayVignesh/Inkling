import { createRoot } from 'react-dom/client';
import Tally from './Tally';

createRoot(document.getElementById('root')).render(<Tally start={[1, 2]} />);
