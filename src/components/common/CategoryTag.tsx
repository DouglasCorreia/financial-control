type CategoryTagProps = {
  name: string;
  color?: string | null;
};

export default function CategoryTag({ name, color }: CategoryTagProps) {
  return (
    <span
      className="inline-block max-w-full rounded-md border border-border bg-muted px-2.5 py-1 text-xs"
      style={
        color
          ? {
              backgroundColor: `color-mix(in srgb, ${color} 15%, var(--card))`,
              color,
            }
          : undefined
      }
    >
      {name}
    </span>
  );
}
