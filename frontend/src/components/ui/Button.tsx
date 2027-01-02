import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#10222E] text-[#FAF7F2] border border-[#10222E] hover:bg-[#1B384B] hover:shadow-md active:scale-[0.99] shadow-sm dark:bg-[#E7DEC9] dark:text-[#0B151D] dark:border-[#E7DEC9] dark:hover:bg-[#FAF7F2]',
  secondary:
    'bg-[#FDFBF7]/85 text-[#10222E] border border-[#D4C8B4] hover:border-[#10222E] hover:bg-[#F3EDE3] active:scale-[0.99] shadow-xs dark:bg-[#162837]/85 dark:text-[#F4EFE6] dark:border-white/15 dark:hover:border-[#D4B275]/60 dark:hover:bg-[#1C3244]',
  accent:
    'bg-[#1F5E5B] text-[#FAF7F2] border border-[#1F5E5B] hover:bg-[#164644] hover:shadow-md active:scale-[0.99] shadow-sm dark:bg-[#31857F] dark:border-[#31857F] dark:hover:bg-[#3C9B94]',
  ghost:
    'bg-transparent text-[#10222E] border border-transparent hover:bg-[#F3EDE3] dark:text-[#F4EFE6] dark:hover:bg-white/10',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-xs tracking-wide',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-7 py-3.5 text-sm md:text-[0.95rem]',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E5B] dark:focus-visible:outline-[#4CA9A3] disabled:opacity-50 disabled:cursor-not-allowed';

type BaseProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
};

type NativeButtonProps = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
    to?: undefined;
  };

type AnchorButtonProps = BaseProps & {
  href: string;
  to?: undefined;
  onClick?: () => void;
};

type RouterButtonProps = BaseProps & {
  to: string;
  state?: unknown;
  href?: undefined;
  onClick?: () => void;
};

export type ButtonProps = NativeButtonProps | AnchorButtonProps | RouterButtonProps;

export function Button(props: ButtonProps) {
  const { variant = 'primary', size = 'md', className = '', children } = props;
  const classes = `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`;

  if ('to' in props && props.to !== undefined) {
    return (
      <Link to={props.to} state={props.state} onClick={props.onClick} className={classes}>
        {children}
      </Link>
    );
  }

  if ('href' in props && props.href !== undefined) {
    return (
      <a href={props.href} onClick={props.onClick} className={classes}>
        {children}
      </a>
    );
  }

  const {
    variant: btnVariant,
    size: btnSize,
    className: btnClassName,
    children: btnChildren,
    type = 'button',
    ...rest
  } = props;
  void btnVariant;
  void btnSize;
  void btnClassName;
  void btnChildren;

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
