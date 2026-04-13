import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Callback() {
  const router = useRouter();

  useEffect(() => {
    const { session, error } = router.query;

    if (error) {
      alert(`Authentication failed: ${error}`);
      router.push('/');
      return;
    }

    if (session) {
      localStorage.setItem('sessionId', session);
      router.push('/');
    }
  }, [router.query, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin text-4xl mb-4">⏳</div>
        <p className="text-gray-600">Completing authentication...</p>
      </div>
    </div>
  );
}
