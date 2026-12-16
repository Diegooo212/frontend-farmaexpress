// App Roles del token sin importar mayúsculas: "admin", "Admin" o "Administrador" → "Admin" (igual que el backend).
const ROLES_CANONICOS = { admin: 'Admin', administrador: 'Admin', operador: 'Operador', cliente: 'Cliente' };
const normalizarRol = (rol) => ROLES_CANONICOS[String(rol).trim().toLowerCase()] || String(rol).trim();

// Claims (datos) de un JWT. Solo se leen para adaptar la interfaz: la firma la validan el API Gateway y el backend.
export function claimsDe(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

// Scopes del claim "scp" (vienen en un solo texto separados por espacios).
export const scopesDe = (claims) => (claims?.scp ? claims.scp.split(' ') : []);

export const rolesDe = (claims) => (Array.isArray(claims?.roles) ? [...new Set(claims.roles.map(normalizarRol))] : []);
