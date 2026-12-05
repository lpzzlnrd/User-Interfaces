import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// El foco visible lo da la regla global :focus-visible de globals.css.
const baseVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-clip-padding font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 outline-none select-none active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.15em]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm hover:bg-[color-mix(in_oklab,var(--theme-primary),black_14%)]",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-[color-mix(in_oklab,var(--theme-secondary),black_14%)]",
        highlight:
          "bg-highlight text-highlight-foreground shadow-sm hover:bg-[color-mix(in_oklab,var(--theme-accent),black_10%)]",
        outline:
          "border-input bg-transparent text-foreground hover:bg-accent aria-expanded:bg-accent",
        ghost:
          "text-foreground hover:bg-accent aria-expanded:bg-accent",
        media:
          "border-white/45 bg-white/10 text-white backdrop-blur-md hover:bg-white/20",
        destructive:
          "bg-destructive text-white shadow-sm hover:bg-[color-mix(in_oklab,var(--theme-danger),black_14%)]",
        link: "h-auto px-0 text-primary-text underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 gap-2 px-4 text-[0.95rem]",
        xs: "h-8 gap-1 rounded-md px-2.5 text-xs",
        sm: "h-9 gap-1.5 px-3 text-sm",
        lg: "h-12 gap-2 px-6 text-base",
        icon: "size-11",
        "icon-xs": "size-8 rounded-md",
        "icon-sm": "size-9",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonVariantProps = VariantProps<typeof baseVariants> & { className?: string }

// Combina con cn para que las clases extra (p. ej. "hidden sm:inline-flex") ganen a las base.
function buttonVariants({ className, ...variants }: ButtonVariantProps = {}) {
  return cn(baseVariants(variants), className)
}

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof baseVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={
        typeof className === "function"
          ? (state) => buttonVariants({ variant, size, className: className(state) })
          : buttonVariants({ variant, size, className })
      }
      {...props}
    />
  )
}

export { Button, buttonVariants }
