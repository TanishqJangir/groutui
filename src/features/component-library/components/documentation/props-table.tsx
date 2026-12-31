import type { DocProp } from "@/features/component-library/lib/component-source";

// Each prop is written the way it stands in the code: name, type, default.
export function PropsTable({ name, props }: { name: string; props: DocProp[] }) {
  if (!props.length) return <p className="text-sm/6 text-muted-foreground">{name} takes no props.</p>;
  return (
    <dl className="space-y-7">
      {props.map((prop) => (
        <div key={prop.name}>
          <dt className="flex items-baseline justify-between gap-4">
            <code className="min-w-0 font-mono text-[13px]/6 break-words">
              <span className="font-medium">{prop.name}</span>
              <span className="text-muted-foreground">: </span>
              <span className="text-[#005cc5] dark:text-[#79b8ff]">{prop.type}</span>
              {prop.fallback !== undefined && <span className="text-muted-foreground"> = {prop.fallback}</span>}
            </code>
            {prop.required && <span className="shrink-0 text-[13px] text-amber-700 dark:text-amber-400">Required</span>}
          </dt>
          <dd className="mt-1 text-sm/6 text-pretty text-muted-foreground">{prop.about}</dd>
        </div>
      ))}
    </dl>
  );
}
