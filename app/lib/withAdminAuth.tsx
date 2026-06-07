import { ComponentType, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from './authContext';

// Wraps any admin page — redirects to /admin/login if not authenticated
export function withAdminAuth<P extends object>(
  WrappedComponent: ComponentType<P>,
): ComponentType<P> {
  function ProtectedPage(props: P) {
    const { admin, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading && !admin) {
        router.replace('/admin/login');
      }
    }, [admin, isLoading, router]);

    if (isLoading) {
      return (
        <div className="flex h-screen items-center justify-center bg-stone-50">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-stone-900 border-t-transparent" />
        </div>
      );
    }

    if (!admin) return null;    // redirect in progress

    return <WrappedComponent {...props} />;
  }

  ProtectedPage.displayName = `withAdminAuth(${WrappedComponent.displayName ?? WrappedComponent.name})`;
  return ProtectedPage;
}