"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Mobile-first bottom sheet built on Radix Dialog (instead of Vaul drag gestures)
 * so touch scrolling works natively with zero accidental drag-to-dismiss, even
 * when the on-screen keyboard shrinks the visual viewport.
 */
interface DrawerProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Root> {
  shouldScaleBackground?: boolean;
  handleOnly?: boolean;
  repositionInputs?: boolean;
}

const Drawer = ({
  shouldScaleBackground: _shouldScaleBackground,
  handleOnly: _handleOnly,
  repositionInputs: _repositionInputs,
  ...props
}: DrawerProps) => <DialogPrimitive.Root {...props} />;
Drawer.displayName = "Drawer";

const DrawerTrigger = DialogPrimitive.Trigger;
const DrawerPortal = DialogPrimitive.Portal;
const DrawerClose = DialogPrimitive.Close;

const DrawerOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] transition-opacity",
      className
    )}
    {...props}
  />
));
DrawerOverlay.displayName = DialogPrimitive.Overlay.displayName;

function useVisualViewportStyle(): React.CSSProperties {
  const [style, setStyle] = React.useState<React.CSSProperties>({});

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const vv = window.visualViewport;

    const update = () => {
      if (window.scrollX !== 0) {
        window.scrollTo({ left: 0, top: window.scrollY });
      }
      if (!vv) {
        setStyle({});
        return;
      }
      // Keep the sheet strictly pinned within [0, innerWidth] so mobile Chrome
      // never shifts or clips the drawer horizontally when opening the keyboard.
      const clampedWidth = Math.min(window.innerWidth, Math.round(vv.width));
      setStyle({
        top: `${Math.max(0, Math.round(vv.offsetTop))}px`,
        height: `${Math.round(vv.height)}px`,
        left: "0px",
        right: "0px",
        width: `${clampedWidth}px`,
        maxWidth: "100%",
        bottom: "auto",
      });
    };

    update();
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("orientationchange", update);
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return style;
}

const DrawerContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, onOpenAutoFocus, ...props }, ref) => {
  const viewportStyle = useVisualViewportStyle();

  return (
    <DrawerPortal>
      <DrawerOverlay />
      {/* Anchors sheet strictly inside the visible viewport above the mobile keyboard */}
      <div
        className="pointer-events-none fixed inset-0 z-50 flex w-full max-w-full items-end justify-center overflow-x-hidden pt-3 sm:pt-6"
        style={viewportStyle}
      >
        <DialogPrimitive.Content
          ref={ref}
          onOpenAutoFocus={(e) => {
            if (onOpenAutoFocus) onOpenAutoFocus(e);
            else e.preventDefault();
          }}
          className={cn(
            "pointer-events-auto relative flex max-h-full w-full min-w-0 max-w-full flex-col overflow-hidden rounded-t-[24px] border border-border bg-card text-card-foreground shadow-2xl outline-none sm:max-w-lg",
            className
          )}
          {...props}
        >
          {/* Header bar with visual pill + explicit 44x44 close button */}
          <div className="relative flex h-12 shrink-0 items-center justify-center border-b border-border/50">
            <span
              aria-hidden="true"
              className="h-1.5 w-12 rounded-full bg-muted-foreground/30"
            />
            <DialogPrimitive.Close
              aria-label="বন্ধ করুন"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>

          {/* Native momentum-scrollable content area */}
          <div
            className="min-h-0 w-full min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain pb-[max(1.5rem,env(safe-area-inset-bottom))]"
            style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
          >
            {children}
          </div>
        </DialogPrimitive.Content>
      </div>
    </DrawerPortal>
  );
});
DrawerContent.displayName = "DrawerContent";

const DrawerHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("grid gap-1 px-4 pt-3 pb-2 text-left sm:px-5", className)} {...props} />
);
DrawerHeader.displayName = "DrawerHeader";

const DrawerFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mt-auto flex flex-col gap-2 px-4 pt-2 pb-4 sm:px-5", className)} {...props} />
);
DrawerFooter.displayName = "DrawerFooter";

const DrawerTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold leading-snug tracking-tight", className)}
    {...props}
  />
));
DrawerTitle.displayName = DialogPrimitive.Title.displayName;

const DrawerDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DrawerDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
