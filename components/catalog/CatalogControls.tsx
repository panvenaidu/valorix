import type { CatalogOption } from '@/lib/valorant-catalog';

export interface CatalogControl {
  name: string;
  label: string;
  options?: CatalogOption[];
  type: 'select' | 'text';
  value: string;
}

export function CatalogControls({
  controls,
  action,
  hidden = {},
  resetHref = action,
}: {
  controls: CatalogControl[];
  action: string;
  hidden?: Record<string, string>;
  resetHref?: string;
}) {
  return (
    <form
      action={action}
      method="get"
      className="border-border bg-surface mb-6 flex min-w-0 flex-wrap gap-3 rounded-lg border p-3 sm:p-4"
    >
      <label className="text-text-tertiary flex min-w-0 flex-[2_1_240px] flex-col gap-1 text-xs font-medium">
        Search this catalog
        <input
          name="q"
          type="search"
          defaultValue={controls.find((item) => item.name === 'q')?.value ?? ''}
          placeholder="Name"
          className="border-border bg-bg-primary/60 text-text-primary placeholder:text-text-tertiary focus:border-border-brand h-10 min-w-0 rounded-lg border px-3 text-sm outline-none"
        />
      </label>
      {controls
        .filter((item) => item.name !== 'q')
        .map((control) => (
          <label
            key={control.name}
            className="text-text-tertiary flex min-w-0 flex-[1_1_130px] flex-col gap-1 text-xs font-medium"
          >
            {control.label}
            {control.type === 'text' ? (
              <input
                name={control.name}
                defaultValue={control.value}
                placeholder={control.label}
                className="border-border bg-bg-primary/60 text-text-primary focus:border-border-brand h-10 min-w-0 rounded-lg border px-2.5 text-sm outline-none"
              />
            ) : (
              <select
                name={control.name}
                defaultValue={control.value}
                className="border-border bg-bg-primary/60 text-text-primary focus:border-border-brand h-10 min-w-0 rounded-lg border px-2.5 text-sm outline-none"
              >
                {control.name !== 'language' ? <option value="">All</option> : null}
                {control.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </label>
        ))}
      <div className="flex items-end gap-2">
        <button
          className="bg-brand hover:bg-brand-dark h-10 cursor-pointer rounded-lg px-4 text-sm font-semibold text-white transition-colors"
          type="submit"
        >
          Apply
        </button>
        <a
          href={resetHref}
          className="border-border bg-surface hover:bg-surface-hover text-text-secondary inline-flex h-10 items-center rounded-lg border px-3 text-sm"
        >
          Reset
        </a>
      </div>
      <input type="hidden" name="page" value="1" />
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </form>
  );
}
