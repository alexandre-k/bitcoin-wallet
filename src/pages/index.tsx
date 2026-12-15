import Head from 'next/head';

import { Avatar } from '@/components/avatar';
import { Content } from '@/components/content-wizard';
import { Version } from '@/components/version';
import styles from '@/styles/Home.module.css';

export default function Home() {
  return (
    <>
      <Head>
        <title>Bitcoin Wallet (testnet)</title>
        <meta name="description" content="Bitcoin testnet wallet" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/bitcoin-wallet/favicon.ico" />
      </Head>
      <main className={styles.main}>
        <div className={styles.wrapper}>
          <Avatar />
          <Content />
        </div>
        <Version />
      </main>
    </>
  );
}
