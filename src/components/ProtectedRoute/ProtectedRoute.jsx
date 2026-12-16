import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { API_SCOPE } from '../../auth/msalConfig';

// Guard de rutas: exige sesión de Entra ID, el scope de la API y, si se indican, alguno de los roles de la persona.
export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  // MSAL todavía procesa la vuelta desde Microsoft, o (si la ruta exige un rol) aún no se conocen los
  // roles: no se decide nada todavía.
  if (loading && (!isAuthenticated || roles?.length)) {
    return <p style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>Verificando tu sesión…</p>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // El token llegó, pero sin el permiso access_as_user: la API rechazaría todas las llamadas.
  if (user.scopes && !user.scopes.includes(API_SCOPE)) {
    return <Navigate to="/" replace />;
  }

  if (roles?.length) {
    const userRoles = user?.roles || [];
    if (!roles.some((role) => userRoles.includes(role))) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
}
