import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import styles from './loading.module.css';

export default function CatalogLoading() {
  return (
    <CatalogFrame>
      <section className={styles.skeleton} aria-busy="true" aria-label="Loading">
        <div className={styles.title} />
        <div className={styles.line} />
        <div className={styles.grid}>
          {Array.from({ length: 10 }, (_, index) => (
            <div key={index} />
          ))}
        </div>
      </section>
    </CatalogFrame>
  );
}
