import { redirect } from 'next/navigation';

/** Email confirmed: the dashboard home greets new accounts ("What do you make?"), so go straight there. */
export default function Welcome() {
  redirect('/app/home');
}
