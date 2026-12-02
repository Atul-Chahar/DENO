import { redirect } from 'next/navigation';

// The idea-validation workspace is retired from the product (2026-12-03); its code stays in
// components/workspace/Workspace.tsx. Everyone starts at the dashboard home.
export default function WorkspacePage() {
  redirect('/app/home');
}
