import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { GLOBAL_COLORS } from '../../configs/configs';
import { LucideSidebarClose } from 'lucide-react';

interface SidebarProps {
  icon: string | React.ReactNode; // icono boton para abrir el sidebar
  title: string; // titulo que se muestra en el header del sidebar: <ico> <title>      <colapseIcon>
  collapseIcon?: string; // icono que se muestra en el header del sidebar, a la izquierda del titulo, si no se provee se usa el mismo que el boton de abrir
  colapseIcon?: string; // icono que se muestra en el header del sidebar, a la izquierda del titulo, si no se provee se usa el mismo que el boton de abrir (deprecated, usar collapseIcon)
  iconProps?: string; // clases adicionales para el icono del botón de abrir el sidebar (ej: "h-6 w-6")
  children?: React.ReactNode; // contenido del sidebar
  defaultOpen?: boolean; // si el sidebar debe estar abierto por defecto (solo para uso no controlado)
  isOpen?: boolean; // si el sidebar está abierto (para uso controlado)
  onOpenChange?: (open: boolean) => void; // callback que se llama cuando cambia el estado de abierto/cerrado del sidebar, recibe el nuevo estado como argumento
  onClick?: () => void; // callback que se llama cuando se hace click en el botón de abrir/cerrar el sidebar, independientemente del estado actual
  className?: string; // clases adicionales para el contenedor del sidebar (ej: "bg-red-500")
  bgProps?: string; // clases adicionales para el fondo del botón de abrir el sidebar (ej: "hover:bg-red-500")
  borderProps?: string; // clases adicionales para el borde del sidebar (ej: "border-red-500"), por defecto se usa
  sidebarWidth?: string; // ancho del sidebar (ej: "300px" o "20rem"), por defecto es "250px"
  side?: 'left' | 'right'; // lado por el que aparece el sidebar, puede ser 'left' o 'right', por defecto es 'right'
  overlayClassName?: string; // clases adicionales para el overlay del sidebar (ej: "bg-black/50")
  bodyClassName?: string; // clases adicionales para el cuerpo del sidebar (ej: "p-4")
  closeOnContentClick?: boolean; // si el sidebar debe cerrarse al hacer click en el contenido, por defecto es false
  sideBarProps?: string; // clases adicionales para el sidebar (ej: "p-4")
  platform?: 'desktop' | 'mobile'; // para aplicar estilos específicos según la plataforma, puede ser 'desktop' o 'mobile'
}

interface SidebarTriggerProps {
  icon: string | React.ReactNode;
  title: string;
  open: boolean;
  onToggle: () => void;
  iconProps?: string;
  bgProps?: string;
  iconLoadError: boolean;
  onIconError: () => void;
  platform: 'desktop' | 'mobile';
}

const SidebarTrigger = ({
  icon,
  title,
  open,
  onToggle,
  iconProps,
  bgProps = '',
  iconLoadError,
  onIconError,
  platform,
}: SidebarTriggerProps) => (
  <button
    type="button"
    aria-label={open ? `Cerrar ${title}` : `Abrir ${title}`}
    aria-expanded={open}
    onClick={onToggle}
    className={`inline-flex items-center justify-center text-white transition-colors hover:bg-white/10 ${platform === 'mobile' ? 'h-15 w-15 rounded-lg' : 'h-12 w-12 rounded-xl'} ${bgProps}`}
  >
    {iconLoadError ? (
      <span aria-hidden="true">+</span>
    ) : typeof icon === 'string' ? (
      <img
        src={icon}
        alt={title}
        className={
          iconProps ||
          (platform === 'mobile' ? 'h-7 w-7 object-contain' : 'h-15 w-15 object-contain')
        }
        onError={onIconError}
      />
    ) : (
      icon
    )}
  </button>
);

interface SidebarPanelHeaderProps {
  title: string;
  headerIcon?: string;
  onClose: () => void;
  platform: 'desktop' | 'mobile';
}

// componente principal del sidebar tiene para abrir y cerrar, header del panel con titulo e icono, y el cuerpo del panel donde se muestra el contenido pasado como children
const SidebarPanelHeader = ({ title, headerIcon, onClose, platform }: SidebarPanelHeaderProps) => (
  <div
    className={`border-b border-white/15 ${platform === 'mobile' ? 'px-6 py-3' : 'px-4 py-3.5'}`}
  >
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {headerIcon && (
          <img
            src={headerIcon}
            alt=""
            className={
              platform === 'mobile'
                ? 'h-8 w-8 shrink-0 rounded-lg border border-white/20 bg-white/10 p-1 object-contain'
                : 'h-9 w-9 shrink-0 rounded-xl border border-white/20 bg-white/10 p-1 object-contain'
            }
          />
        )}
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.28em] text-white/65">Navegación</p>
          <h2
            className={`truncate font-semibold text-white ${platform === 'mobile' ? 'text-[15px]' : 'text-base'}`}
          >
            {title}
          </h2>
        </div>
      </div>

      <button
        type="button"
        aria-label={`Cerrar ${title}`}
        onClick={onClose}
        className={`inline-flex items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white ${platform === 'mobile' ? 'h-10 w-10' : 'h-9 w-9'}`}
      >
        <LucideSidebarClose />
      </button>
    </div>
  </div>
);

/**
 *
 * @param icon  icono del botón que abre el sidebar
 * @param title titulo que se muestra en el header del sidebar
 * @param collapseIcon icono que se muestra en el header del sidebar, a la izquierda del titulo, si no se provee se usa el mismo que el botón de abrir
 * @param children contenido del sidebar
 * @param defaultOpen si el sidebar debe estar abierto por defecto (solo para uso no controlado)
 * @param isOpen si el sidebar está abierto (para uso controlado)
 * @param onOpenChange callback que se llama cuando cambia el estado de abierto/cerrado del sidebar, recibe el nuevo estado como argumento
 * @param onClick callback que se llama cuando se hace click en el botón de abrir/cerrar el sidebar, independientemente del estado actual
 * @param className clases adicionales para el contenedor del sidebar (ej: "bg-red-500")
 * @param bgProps clases adicionales para el fondo del botón de abrir el sidebar (ej: "hover:bg-red-500")
 * @param borderProps clases adicionales para el borde del sidebar (ej: "border-red-500"), por defecto se usa GLOBAL_COLORS.PRINCIPAL_BORDER
 * @param sidebarWidth ancho del sidebar (ej: "300px" o "20rem"), por defecto es "250px"
 * @param side lado por el que aparece el sidebar, puede ser 'left' o 'right', por defecto es 'right'
 * @param overlayClassName clases adicionales para el overlay del sidebar (ej: "bg-black/50")
 * @param bodyClassName clases adicionales para el cuerpo del sidebar (ej: "p-4")
 * @param closeOnContentClick si el sidebar debe cerrarse al hacer click en el contenido, por defecto es false
 * @param sideBarProps clases adicionales para el sidebar (ej: "p-4")
 * @param platform para aplicar estilos específicos según la plataforma, puede ser 'desktop' o 'mobile'
 * @returns
 */
const Sidebar: React.FC<SidebarProps> = ({
  icon,
  title,
  collapseIcon,
  colapseIcon,
  children,
  defaultOpen = false,
  isOpen,
  onOpenChange,
  onClick,
  className = '',
  bgProps = '',
  borderProps = GLOBAL_COLORS.border_main,
  sidebarWidth = '250px',
  sideBarProps = '',
  side = 'right',
  overlayClassName = '',
  bodyClassName,
  closeOnContentClick = false,
  iconProps,
  platform = 'desktop',
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [iconLoadError, setIconLoadError] = useState(false);
  const [isViewportMobile, setIsViewportMobile] = useState(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.matchMedia('(max-width: 900px)').matches;
  });
  const open = isOpen ?? internalOpen;
  const headerIcon = collapseIcon ?? colapseIcon;
  const isMobile = platform === 'mobile' || (platform !== 'mobile' && isViewportMobile);
  const panelInset = isMobile ? 0 : 0;
  const panelWidth = isMobile ? '100vw' : sidebarWidth;
  const panelHeight = isMobile ? 'auto' : 'calc(100dvh)';
  const panelBottom = isMobile ? 'auto' : panelInset;
  const panelMaxWidth = isMobile ? '100vw' : 'min(100vw - 4rem, 28rem)';
  const panelMaxHeight = isMobile ? 'calc(100dvh - env(safe-area-inset-top, 0px))' : 'calc(100dvh)';
  const panelRadiusClass = isMobile ? '' : 'rounded-[1.75rem]';
  const bodyPaddingClass = isMobile ? 'px-3 py-3' : 'px-4 py-4';
  const setOpen = (nextOpen: boolean) => {
    if (isOpen === undefined) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const closeSidebar = () => setOpen(false);

  const toggleSidebar = () => {
    setOpen(!open);
    onClick?.();
  };

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(max-width: 900px)');
    const handleChange = (event: MediaQueryListEvent) => {
      setIsViewportMobile(event.matches);
    };

    setIsViewportMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const originalOverflow = document.body.style.overflow;
    const originalOverflowX = document.body.style.overflowX;
    const originalBodyPaddingRight = document.body.style.paddingRight;
    const originalHtmlOverflowX = document.documentElement.style.overflowX;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSidebar();
      }
    };

    document.body.style.overflow = 'hidden';
    document.body.style.overflowX = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.documentElement.style.overflowX = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.overflowX = originalOverflowX;
      document.body.style.paddingRight = originalBodyPaddingRight;
      document.documentElement.style.overflowX = originalHtmlOverflowX;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const sidebarOverlay = (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        pointerEvents: 'auto',
      }}
    >
      <button
        type="button"
        aria-label={`Cerrar ${title}`}
        onClick={closeSidebar}
        className={overlayClassName || 'bg-transparent'}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 1,
          transition: 'opacity 180ms ease',
        }}
      />

      <aside
        aria-hidden={!open}
        style={{
          position: 'absolute',
          top: panelInset,
          bottom: panelBottom,
          [side === 'right' ? 'right' : 'left']: panelInset,
          width: panelWidth,
          height: panelHeight,
          maxWidth: panelMaxWidth,
          maxHeight: panelMaxHeight,
          display: open ? 'block' : 'none',
        }}
        className={className}
      >
        <div
          className={`${GLOBAL_COLORS.bg_main} ${borderProps} ${panelRadiusClass} ${sideBarProps}`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            height: isMobile ? 'auto' : '100%',
            maxHeight: '100%',
            width: '100%',
            overflow: 'hidden',
            boxShadow: isMobile
              ? '0 18px 40px rgba(15, 23, 42, 0.22)'
              : '0 20px 50px rgba(15, 23, 42, 0.26)',
          }}
        >
          <SidebarPanelHeader
            title={title}
            headerIcon={headerIcon}
            onClose={closeSidebar}
            platform={platform}
          />

          <div
            className={`${bodyPaddingClass} ${bodyClassName || ''}`}
            style={{
              flex: isMobile ? '0 1 auto' : 1,
              minHeight: 0,
              overflowY: 'auto',
              overflowX: 'hidden',
            }}
            onClick={closeOnContentClick ? closeSidebar : undefined}
          >
            {children}
          </div>
        </div>
      </aside>
    </div>
  );

  return (
    <>
      <SidebarTrigger
        icon={icon}
        title={title}
        open={open}
        onToggle={toggleSidebar}
        platform={platform}
        iconProps={iconProps}
        bgProps={bgProps}
        iconLoadError={iconLoadError}
        onIconError={() => setIconLoadError(true)}
      />

      {open
        ? typeof document !== 'undefined'
          ? createPortal(sidebarOverlay, document.body)
          : sidebarOverlay
        : null}
    </>
  );
};

interface SidebarItemProps {
  label: string;
  onClick?: () => void;
  className?: string;
}

export const SidebarItem: React.FC<SidebarItemProps> = ({ label, onClick, className = '' }) => {
  return (
    <button type="button" className={className} onClick={onClick}>
      {label}
    </button>
  );
};

export default Sidebar;
