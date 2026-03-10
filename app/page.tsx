import { redirect } from 'next/navigation';

export default function Home() {
  // Automatically redirect the root URL to the dashboard.
  // The ProtectedRoute inside /dashboard will handle kicking unauthenticated users to /login.
  redirect('/dashboard');
}
