import clsx from "clsx";

// Soft, desaturated pairs — enough hue variety to tell patients apart at a
// glance without the screen reading as colorful/SaaS.
const PALETTE = [
  { bg: "linear-gradient(145deg,#D5ECEC,#9FD0CF)", fg: "#0B4D51" },
  { bg: "linear-gradient(145deg,#FBEBCB,#F0CD8D)", fg: "#6E450A" },
  { bg: "linear-gradient(145deg,#FBDDDE,#F1B4B8)", fg: "#8A2A33" },
  { bg: "linear-gradient(145deg,#DDEAF6,#AFCBE6)", fg: "#24486B" },
  { bg: "linear-gradient(145deg,#E9E1F3,#C9B7E0)", fg: "#4E3470" },
  { bg: "linear-gradient(145deg,#E8EDDB,#C5D2A6)", fg: "#45521F" },
];

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const SIZES = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-11 w-11 text-[14px]",
  lg: "h-16 w-16 text-[20px]",
  xl: "h-20 w-20 text-[26px]",
};

export default function Avatar({ name = "", initials, size = "md", className }) {
  const label = initials || name.slice(0, 2).toUpperCase();
  const { bg, fg } = PALETTE[hashString(name || label) % PALETTE.length];
  return (
    <span
      className={clsx(
        "inline-flex items-center justify-center rounded-full font-semibold shrink-0 tracking-tight",
        SIZES[size],
        className
      )}
      style={{ background: bg, color: fg }}
    >
      {label}
    </span>
  );
}
