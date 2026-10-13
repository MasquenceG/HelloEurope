import { usePath } from './router';
import { About } from '../screens/About';
import { Countries } from '../screens/Countries';
import { Home } from '../screens/Home';
import { FindCountry } from '../screens/game/FindCountry';
import { Learn } from '../screens/game/Learn';
import { Qcm } from '../screens/game/Qcm';
import { Write } from '../screens/game/Write';

export function App() {
  const path = usePath();
  switch (path) {
    case '/pays': return <Countries />;
    case '/apropos': return <About />;
    case '/jouer/learn': return <Learn />;
    case '/jouer/qcm': return <Qcm />;
    case '/jouer/write': return <Write />;
    case '/jouer/find-country': return <FindCountry />;
    default: return <Home />;
  }
}
