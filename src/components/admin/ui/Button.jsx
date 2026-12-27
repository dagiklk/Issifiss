import clsx from "clsx";
import { forwardRef } from "react";

const VARIANTS = {
  primary: "bg-ink text-white shadow-soft hover:bg-ink-soft",
  accent:
    "shine text-white bg-gradient-to-b from-sage-600 to-sage-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_14px_28px_-12px_rgba(13,98,101,0.75)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_18px_34px_-12px_rgba(13,98,101,0.9)]",
  secondary: "glass-soft text-ink hover:bg-white",
  ghost: "bg-transparent text-ink hover:bg-white/70",
  danger: "border border-rose-200 bg-white/70 text-rose-600 hover:bg-rose-50",
  // Para usar sobre superficies de color (.glass-tint).
  invert: "shine bg-white text-sage-700 shadow-soft hover:bg-sage-50",
};

const SIZES = {
  sm: "h-11 px-4 text-[14px] gap-1.5",
  md: "h-12 px-6 text-[15px] gap-2",
  lg: "h-14 px-6 sm:px-8 text-[16px] sm:text-[16.5px] gap-2",
};

/**
 * Base pressable button. Feedback lives on press (:active), not on release —
 * see apple-design skill, "Response". Keep durations under 200ms.
 */
const Button = forwardRef(function Button(
  { as: Component = "button", variant = "primary", size = "md", block, className, children, ...props },
  ref
) {
  return (
    <Component
      ref={ref}
      className={clsx(
        "inline-flex items-center justify-center rounded-full font-semibold select-none",
        "transition-[transform,background-color,box-shadow,opacity] duration-300 ease-out",
        "active:scale-[0.96] disabled:opacity-40 disabled:pointer-events-none",
        block && "w-full",
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
});

export default Button;
