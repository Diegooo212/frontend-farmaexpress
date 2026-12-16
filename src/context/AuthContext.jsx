import { createContext, useContext, useEffect, useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { InteractionStatus } from '@azure/msal-browser';
import { getMe } from '../api/authApi';
import { apiRequest, isAzureConfigured, loginRequest, signUpRequest } from '../auth/msalConfig';
import { claimsDe, rolesDe, scopesDe } from '../utils/jwt';

const AuthContext = createContext(null);

// Ruta absoluta a la que MSAL debe volver después de pasar por Microsoft.
const volverA = (to) => {
  if (!to) return window.location.href;
  const path = typeof to === 'string' ? to : `${to.pathname || '/'}${to.search || ''}${to.hash || ''}`;
  return new URL(path, window.location.origin).href;
};

export function AuthContextProvider({ children }) {
  const { instance, accounts, inProgress } = useMsal();
  const account = instance.getActiveAccount() || accounts[0] || null;
  const claims = account?.idTokenClaims || {};
  const oid = claims.oid || account?.localAccountId || null;
  const homeAccountId = account?.homeAccountId || null;

  // Perfil guardado en el BFF (se crea en el primer ingreso). Se asocia al oid para no mezclar cuentas.
  // "listo" indica que ya se consultó (con o sin éxito), para no dejar la app esperando si el BFF no responde.
  const [perfil, setPerfil] = useState({ oid: null, datos: null, listo: false });

  // Claims del access token de la API: de ahí salen los App Roles ("roles") y los permisos ("scp").
  const [acceso, setAcceso] = useState({ oid: null, claims: null });

  useEffect(() => {
    if (!homeAccountId || inProgress !== InteractionStatus.None) return;
    let cancelled = false;
    instance
      .acquireTokenSilent({ ...apiRequest, account: instance.getAccount({ homeAccountId }) })
      .then(({ accessToken }) => {
        if (!cancelled) setAcceso({ oid, claims: claimsDe(accessToken) });
      })
      // Sin token (sesión vencida), httpClient vuelve a pedir el inicio de sesión en la primera llamada.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [instance, homeAccountId, oid, inProgress]);

  useEffect(() => {
    if (!oid || inProgress !== InteractionStatus.None) return;
    let cancelled = false;
    getMe()
      .then((datos) => {
        if (!cancelled) setPerfil({ oid, datos, listo: true });
      })
      .catch(() => {
        // Sin backend se usan los datos del token; el guard y la UI siguen funcionando.
        if (!cancelled) setPerfil({ oid, datos: null, listo: true });
      });
    return () => {
      cancelled = true;
    };
  }, [oid, inProgress]);

  const datos = perfil.oid === oid ? perfil.datos : null;
  const perfilListo = perfil.oid === oid && perfil.listo;
  const claimsApi = acceso.oid === oid ? acceso.claims : null;
  // Los roles se leen del access token de la API (con dos App Registrations, el ID token del login no los trae).
  // El backend vuelve a comprobarlos en cada petición; /auth/me y el ID token quedan como respaldo.
  const rolesToken = [rolesDe(claimsApi), rolesDe({ roles: datos?.roles }), rolesDe(claims)].find((r) => r.length > 0) || [];
  const email =
    datos?.email || claims.email || (claims.preferred_username?.includes('@') ? claims.preferred_username : null) || null;

  // Roles de los App Roles de Entra ID. Sin rol asignado, la persona es Cliente.
  const user = account
    ? {
        id: oid,
        nombre: datos?.nombre || claims.name || account.name || email || 'Usuario',
        email,
        roles: rolesToken.length > 0 ? rolesToken : ['Cliente'],
        // null mientras no se conocen; luego, por ejemplo, ['access_as_user'].
        scopes: claimsApi ? scopesDe(claimsApi) : null,
      }
    : null;

  // OIDC Authorization Code + PKCE: MSAL redirige a la página del tenant y al volver canjea el código.
  const login = (to) => {
    if (!isAzureConfigured) return;
    instance.loginRedirect({ ...loginRequest, redirectStartPage: volverA(to) });
  };

  // Abre el user flow de registro del tenant (crear cuenta con correo y contraseña).
  const register = (to) => {
    if (!isAzureConfigured) return;
    instance.loginRedirect({ ...signUpRequest, redirectStartPage: volverA(to) });
  };

  const logout = () => {
    instance.logoutRedirect({ account, postLogoutRedirectUri: window.location.origin });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(account),
        // Mientras MSAL procesa la vuelta desde Microsoft, o no se conocen los roles (token o BFF), los guards
        // esperan en vez de redirigir (así un Admin no es enviado fuera del panel antes de saber su rol).
        loading: inProgress !== InteractionStatus.None || (Boolean(oid) && !claimsApi && !perfilListo),
        login,
        register,
        logout,
        microsoftEnabled: isAzureConfigured,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthContextProvider');
  return ctx;
}
