import clsx from "clsx";

export default function Card({ as: Component = "div", className, interactive, children, ...props }) {
  return (
    <Component
      className={clsx(
        "glass-soft rounded-3xl",
        interactive &&
          "glass-press cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
