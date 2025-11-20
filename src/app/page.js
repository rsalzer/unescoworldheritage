import { getSites } from '@/lib/api';
import Map from '@/components/Map';
import styles from './page.module.css';

export default async function Home() {
  const sites = await getSites();

  return (
    <main className={styles.main}>
      <div className={styles.header}>
        <h1>UNESCO World Heritage Sites</h1>
        <p>{sites.length} sites discovered</p>
      </div>
      <Map sites={sites} />
    </main>
  );
}
