import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import Sidebar from './Sidebar';

export default function ProtectedLayout() {
  const { usuario, carregando } = useAuth();

  if (carregando) {
    return <div className="flex items-center justify-center h-screen text-slate-400">Carregando...</div>;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="md:ml-64 md:w-[calc(100%-16rem)] p-4 md:p-8">
        <div className="max-w-screen-2xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}