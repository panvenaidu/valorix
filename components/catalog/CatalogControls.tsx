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
      className="panel mb-7 flex min-w-0 flex-wrap gap-3 p-3 sm:p-4"
    >
      <label className="flex min-w-0 flex-[2_1_240px] flex-col gap-1.5 text-[10.5px] font-bold tracking-[0.16em] text-[#6f7885] uppercase">
        Search
        <input
          name="q"
          type="search"
          defaultValue={controls.find((item) => item.name === 'q')?.value ?? ''}
          placeholder="Search by name"
          className="field"
        />
      </label>
      {controls
        .filter((item) => item.name !== 'q')
        .map((control) => (
          <label
            key={control.name}
            className="flex min-w-0 flex-[1_1_130px] flex-col gap-1.5 text-[10.5px] font-bold tracking-[0.16em] text-[#6f7885] uppercase"
          >
            {control.label}
            {control.type === 'text' ? (
              <input
                name={control.name}
                defaultValue={control.value}
                placeholder={control.label}
                className="field"
              />
            ) : (
              <select
                name={control.name}
                defaultValue={control.value}
                className="field"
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
          className="btn btn-primary cursor-pointer"
          style={{ minHeight: 46 }}
          type="submit"
        >
          Apply
        </button>
        <a
          href={resetHref}
          className="btn btn-ghost"
          style={{ minHeight: 46 }}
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
