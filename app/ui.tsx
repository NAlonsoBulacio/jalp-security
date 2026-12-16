import type { ComponentPropsWithoutRef, ReactNode } from "react";

export function asset(file: string) {
  return `/figma/${file}`;
}

export function Icon({ name, className }: { name: string; className?: string }) {
  return <img className={className ? `icon ${className}` : "icon"} src={asset(`${name}.svg`)} alt="" />;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="section-label">
      <Icon name="signal" />
      {children}
    </p>
  );
}

type ActionLinkProps = ComponentPropsWithoutRef<"a"> & {
  variant?: "amber" | "dark" | "outline" | "outline-light" | "text";
  arrow?: boolean;
};

export function ActionLink({
  variant = "amber",
  arrow = true,
  className = "",
  children,
  ...props
}: ActionLinkProps) {
  const lightArrow = variant === "dark" || variant === "outline-light";
  return (
    <a {...props} className={`button button--${variant} ${className}`}>
      {children}
      {arrow && <Icon name={lightArrow ? "arrow-light" : "arrow-dark"} />}
    </a>
  );
}

export function ResponsiveArtwork({
  name,
  mobile,
  className,
  breakpoint = 760,
}: {
  name: string;
  mobile: string;
  className?: string;
  breakpoint?: number;
}) {
  return (
    <picture className={className}>
      <source media={`(max-width: ${breakpoint}px)`} srcSet={asset(`${mobile}.svg`)} />
      <img src={asset(`${name}.svg`)} alt="" />
    </picture>
  );
}
