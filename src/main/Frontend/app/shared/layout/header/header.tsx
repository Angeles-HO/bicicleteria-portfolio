import './header.scss';
import { useEffect, useState } from 'react';
import {
  ShieldPlus,
  LogIn,
  LogOut,
  Store,
  ShoppingBasket,
  ShoppingCart,
  Wrench,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { useCart } from '../../cart/CartContext';
import {
  HeaderBrand,
  HeaderContainer,
  HeaderHamburger,
  HeaderHamburgerButton,
} from './header-components';
import Sidebar from '../../components/sidebar';

const Header = () => {
  const { user, logout } = useAuth();
  const { totalUnits } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isAdmin = user?.role === 'admin';

  const closeMenu = () => setIsMenuOpen(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1051px)');
    const handleDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsMenuOpen(false);
      }
    };

    if (mediaQuery.matches) {
      setIsMenuOpen(false);
    }

    mediaQuery.addEventListener('change', handleDesktop);

    return () => {
      mediaQuery.removeEventListener('change', handleDesktop);
    };
  }, []);

  const navigationItems = [
    { title: 'TIENDA', link: '/tienda', icon: Store },
    { title: 'SERVICIO TECNICO', link: '/servicio-tecnico', icon: Wrench },
    { title: 'SEGUIMIENTO', link: '/seguimiento', icon: Truck },
    ...(isAdmin ? [{ title: 'ADMIN', link: '/administracion', icon: ShieldPlus }] : []),
  ];

  return (
    <HeaderContainer>
      <div className="header-shell">
        <div className="header-content">
          <div className="sec_izq">
            <HeaderBrand to="/" containerProps={{ onClick: closeMenu }}>
              <span className="store-logo" aria-label="Velostore">
                VELO<span>STORE</span>
              </span>
            </HeaderBrand>
          </div>

          <HeaderHamburger isOpen={isMenuOpen} onClick={() => setIsMenuOpen((value) => !value)} />

          <div className={`header-panel ${isMenuOpen ? 'is-open' : ''}`}>
            <div className="sec_cent">
              <nav className="app-header__nav" aria-label="Categorias de tienda">
                {navigationItems.map((item) => {
                  const Icon = item.icon;

                  return (
                    <HeaderHamburgerButton
                      key={item.title}
                      title={item.title}
                      link={item.link}
                      icon={<Icon size={16} strokeWidth={2.2} />}
                      onClick={closeMenu}
                    />
                  );
                })}
              </nav>
            </div>

            <div className="sec_derecha">
              <div className="app-header__session">
                {user ? (
                  <>
                    <span className={`app-header__welcome ${isAdmin ? 'is-admin' : ''}`}>
                      {`${user.username} · ${user.role}`}
                    </span>
                    <HeaderHamburgerButton
                      title="Salir"
                      variant="button"
                      icon={<LogOut size={16} strokeWidth={2.2} />}
                      onClick={() => {
                        logout();
                        closeMenu();
                      }}
                    />
                  </>
                ) : (
                  <HeaderHamburgerButton
                    title="Ingresar"
                    link="/login"
                    icon={<LogIn size={16} strokeWidth={2.2} />}
                    onClick={closeMenu}
                  />
                )}

                <Link className="store-cart" to="/carrito" onClick={closeMenu} aria-label="Carrito">
                  <ShoppingCart size={17} strokeWidth={2.2} />
                  <span>{totalUnits}</span>
                </Link>

                <Sidebar
                  icon={<ShoppingBasket size={17} strokeWidth={2.2} />}
                  title="Accesos rapidos"
                  onClick={closeMenu}
                  side="right"
                >
                  <div className="header-sidebar">
                    <p className="header-sidebar__title">Panel rapido</p>
                    <Link to="/tienda" onClick={closeMenu}>
                      Tienda general
                    </Link>
                    <Link to="/tienda?categoria=bicicletas" onClick={closeMenu}>
                      Bicicletas
                    </Link>
                    <Link to="/tienda?categoria=repuestos" onClick={closeMenu}>
                      Repuestos
                    </Link>
                    <Link to="/servicio-tecnico" onClick={closeMenu}>
                      Servicio tecnico
                    </Link>
                    <Link to="/carrito" onClick={closeMenu}>
                      Carrito y checkout
                    </Link>
                    <Link to="/seguimiento" onClick={closeMenu}>
                      Seguimiento de envios
                    </Link>
                    {isAdmin ? (
                      <Link to="/administracion" onClick={closeMenu}>
                        Panel de administracion
                      </Link>
                    ) : null}
                  </div>
                </Sidebar>
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`header-mobile-overlay ${isMenuOpen ? 'is-open' : ''}`}
            aria-label="Cerrar menu"
            onClick={closeMenu}
          />
        </div>
      </div>
    </HeaderContainer>
  );
};

export default Header;
