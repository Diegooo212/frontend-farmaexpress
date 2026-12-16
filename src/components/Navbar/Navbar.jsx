import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Activity, Boxes, ClipboardList, CreditCard, Files, Network, Package, Pill, LogOut, Waves } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import Logo from '../Logo/Logo';
import styles from './Navbar.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Cola de trabajo', icon: ClipboardList },
  { to: '/recetas', label: 'Todas las recetas', icon: Files },
  { to: '/pedidos', label: 'Pedidos', icon: Package },
  { to: '/inventario', label: 'Inventario y lotes', icon: Boxes, soloAdmin: true },
  { to: '/analitica', label: 'Analítica en vivo', icon: Activity, soloAdmin: true },
  { to: '/medios-de-pago', label: 'Medios de pago', icon: CreditCard, soloAdmin: true },
  { to: '/rabbitmq', label: 'RabbitMQ', icon: Network, soloAdmin: true },
  { to: '/kafka', label: 'Kafka', icon: Waves, soloAdmin: true },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const userName = user?.nombre || 'Usuario';
  const role = user?.roles?.includes('Admin') ? 'Administrador' : 'Operador';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brandRow}>
        <Logo to="/dashboard" inverted />
        <ThemeToggle inverted />
      </div>

      <nav className={styles.nav} aria-label="Panel de farmacia">
        {NAV_ITEMS.filter((item) => !item.soloAdmin || user?.roles?.includes('Admin')).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `${styles.link} ${isActive ? styles.linkActive : ''}`}
          >
            <Icon size={19} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
        <Link to="/catalogo" className={styles.link}>
          <Pill size={19} aria-hidden="true" />
          Catálogo
        </Link>
      </nav>

      <div className={styles.footer}>
        <div className={styles.user}>
          <span className={styles.userName}>{userName}</span>
          <span className={styles.userRole}>{role}</span>
        </div>
        <button className={styles.logout} onClick={handleLogout} aria-label="Cerrar sesión" title="Cerrar sesión">
          <LogOut size={19} />
        </button>
      </div>
    </aside>
  );
}
