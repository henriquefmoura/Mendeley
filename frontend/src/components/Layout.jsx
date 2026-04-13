import Link from 'next/link';
import { useRouter } from 'next/router';

export default function Layout({ children }) {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link href="/" className="text-xl font-bold text-indigo-600">
                📚 Mendeley AI
              </Link>
              <div className="hidden md:flex gap-6">
                <NavLink href="/" current={router.pathname === '/'}>
                  Papers
                </NavLink>
                <NavLink href="/summaries" current={router.pathname === '/summaries'}>
                  Summaries
                </NavLink>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <AuthStatus />
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}

function NavLink({ href, current, children }) {
  return (
    <Link
      href={href}
      className={`text-sm font-medium transition-colors ${
        current ? 'text-indigo-600' : 'text-gray-600 hover:text-gray-900'
      }`}
    >
      {children}
    </Link>
  );
}

function AuthStatus() {
  if (typeof window === 'undefined') return null;
  const sessionId = typeof window !== 'undefined' ? localStorage.getItem('sessionId') : null;

  const handleLogin = async () => {
    try {
      const { authUrl } = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/auth/login`
      ).then((r) => r.json());
      window.location.href = authUrl;
    } catch {
      alert('Failed to start login');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('sessionId');
    window.location.reload();
  };

  if (sessionId) {
    return (
      <button
        onClick={handleLogout}
        className="text-sm text-gray-600 hover:text-red-600 transition-colors"
      >
        Logout
      </button>
    );
  }

  return (
    <button
      onClick={handleLogin}
      className="bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
    >
      Connect Mendeley
    </button>
  );
}
