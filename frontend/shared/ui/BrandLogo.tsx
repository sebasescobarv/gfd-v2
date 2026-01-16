type Props = {
  size?: "sm" | "md" | "lg";
  className?: string;
};

export default function BrandLogo({ size = "md", className }: Props) {
  const map = {
    sm: 140,
    md: 180,
    lg: 240,
  } as const;

  const w = map[size];

  return (
    <img
      src="/brand/gfd-horizontal.png"
      alt="Green Field (GFD)"
      className={className}
      style={{
        width: w,
        height: "auto",
        display: "block",
        maxWidth: "100%",
      }}
    />
  );
}
