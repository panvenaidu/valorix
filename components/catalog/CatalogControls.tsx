import type { CatalogOption } from '@/lib/valorant-catalog';
import styles from './collections.module.css';

export interface CatalogControl {
  name: string;
  label: string;
  options?: CatalogOption[];
  type: 'select' | 'text';
  value: string;
}

/** Search first, then the few filters a collection has. A plain form, so it works before any script loads. */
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
    <form action={action} method="get" className={styles.controls}>
      <label className={styles.search}>
        <span className="sr-only">Search</span>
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
          <label key={control.name} className={styles.pick}>
            <span className="sr-only">{control.label}</span>
            {control.type === 'text' ? (
              <input name={control.name} defaultValue={control.value} placeholder={control.label} className="field" />
            ) : (
              <select name={control.name} defaultValue={control.value} className="field">
                {control.name !== 'language' ? <option value="">{control.label}: all</option> : null}
                {control.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {control.name === 'language' ? option.label : `${control.label}: ${option.label.toLowerCase()}`}
                  </option>
                ))}
              </select>
            )}
          </label>
        ))}
      <button className="btn btn-primary cursor-pointer" type="submit">
        Apply
      </button>
      <a href={resetHref} className={styles.reset}>
        Reset
      </a>
      <input type="hidden" name="page" value="1" />
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </form>
  );
}
