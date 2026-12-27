import { Toaster as Sonner } from "sonner";

export default function Toaster() {
  return (
    <Sonner
      position="top-center"
      gap={8}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex items-center gap-2.5 rounded-full border border-white/20 bg-ink/85 backdrop-blur-xl text-white text-[13.5px] font-medium px-5 py-3.5 shadow-raised w-[calc(100vw-2rem)] max-w-[360px]",
          success: "",
          error: "bg-rose-600",
        },
      }}
    />
  );
}
