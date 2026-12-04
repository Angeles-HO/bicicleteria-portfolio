import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

function classNames(...values: Array<string | undefined>) {
  return values.filter(Boolean).join(' ');
}

interface HeaderTitleProps {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  textProps?: HTMLAttributes<HTMLHeadingElement>;
  containerProps?: HTMLAttributes<HTMLDivElement>;
}

interface HeaderActionsProps {
  title: string;
  actions: ReactNode;
  containerProps?: HTMLAttributes<HTMLDivElement>;
  textProps?: HTMLAttributes<HTMLHeadingElement>;
  icon?: ReactNode;
}

interface HeaderHamburgerProps {
  onClick: () => void;
  isOpen: boolean;
  containerProps?: HTMLAttributes<HTMLDivElement>;
  buttonProps?: ButtonHTMLAttributes<HTMLButtonElement>;
}

interface HeaderHamburgerButtonProps {
  title: string;
  link?: string;
  textProps?: HTMLAttributes<HTMLSpanElement>;
  icon?: ReactNode;
  containerProps?: HTMLAttributes<HTMLElement>;
  isActive?: boolean;
  onClick?: () => void;
  variant?: 'link' | 'button';
}

interface HeaderProps {
  children: ReactNode;
  containerProps?: HTMLAttributes<HTMLElement>;
}

export const HeaderContainer = ({ children, containerProps }: HeaderProps) => {
  return (
    <header className="app-header" {...containerProps}>
      {children}
    </header>
  );
};

export const HeaderTitle = ({ title, subtitle, textProps }: HeaderTitleProps) => {
  return (
    <div className="header-title">
      <div className="header-title__text">
        <h1 {...textProps}>{title}</h1>
        {subtitle && <p className="header-title__subtitle">{subtitle}</p>}
      </div>
    </div>
  );
};

export const HeaderActions = ({
  title,
  actions,
  containerProps,
  textProps,
  icon,
}: HeaderActionsProps) => {
  return (
    <div className="header-actions" {...containerProps}>
      <div className="header-actions__title">
        {icon && <span className="header-actions__icon">{icon}</span>}
        <h2 {...textProps}>{title}</h2>
      </div>
      <div className="header-actions__actions">{actions}</div>
    </div>
  );
};

export const HeaderHamburger = ({
  onClick,
  isOpen,
  containerProps,
  buttonProps,
}: HeaderHamburgerProps) => {
  return (
    <div className="header-hamburger" {...containerProps}>
      <button
        type="button"
        className={`header-hamburger__button ${isOpen ? 'is-open' : ''}`}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Cerrar menu' : 'Abrir menu'}
        onClick={onClick}
        {...buttonProps}
      >
        <span />
        <span />
        <span />
      </button>
    </div>
  );
};

export const HeaderHamburgerButton = ({
  title,
  link,
  textProps,
  icon,
  containerProps,
  isActive = false,
  onClick,
  variant = 'link',
}: HeaderHamburgerButtonProps) => {
  const baseClassName = classNames('header-link', isActive ? 'is-active' : undefined);
  const { className: containerClassName, ...containerPropsWithoutClass } = containerProps ?? {};

  const content = (
    <>
      {icon ? <span className="header-link__icon">{icon}</span> : null}
      <span {...textProps}>{title}</span>
    </>
  );

  if (variant === 'button') {
    return (
      <button
        type="button"
        className={classNames(baseClassName, containerClassName)}
        onClick={onClick}
        {...containerPropsWithoutClass}
      >
        {content}
      </button>
    );
  }

  return (
    <NavLink
      to={link ?? '/'}
      className={({ isActive: navIsActive }) =>
        classNames(baseClassName, navIsActive ? 'is-active' : undefined, containerClassName)
      }
      onClick={onClick}
      {...containerPropsWithoutClass}
    >
      {content}
    </NavLink>
  );
};

export const HeaderBrand = ({
  to,
  children,
  containerProps,
}: {
  to: string;
  children: ReactNode;
  containerProps?: HTMLAttributes<HTMLAnchorElement>;
}) => {
  const { className: containerClassName, ...containerPropsWithoutClass } = containerProps ?? {};

  return (
    <Link
      to={to}
      className={classNames('app-header__brand', containerClassName)}
      {...containerPropsWithoutClass}
    >
      {children}
    </Link>
  );
};

export type {
  HeaderTitleProps,
  HeaderActionsProps,
  HeaderHamburgerProps,
  HeaderHamburgerButtonProps,
  HeaderProps,
};
