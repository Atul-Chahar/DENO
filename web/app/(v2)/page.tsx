import { Home } from './home';

// Static, refreshed every 5 minutes (live price and licences left). docs/27 §7.
export const revalidate = 300;

export default function WorldHome() {
  return <Home country={null} />;
}
