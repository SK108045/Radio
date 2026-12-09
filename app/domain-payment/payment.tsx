import Image from 'next/image'
import { ArrowUpRight, ShieldAlert } from 'lucide-react'
import styles from './payment.module.css'

const TRUEHOST_CLIENT_AREA = 'https://truehost.co.ke/cloud/clientarea.php'

export default function SuspendedAccountNotice({ requestDate }: { requestDate?: string }) {
  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <a href="https://truehost.co.ke/" target="_blank" rel="noreferrer" className={styles.brand} aria-label="TrueHost website">
            <Image src="/truehost-logo.svg" width={219} height={32} alt="TrueHost" priority />
            <span>HOSTING PROVIDER</span>
          </a>

          <div className={styles.status}>
            <span className={styles.statusDot} />
            <span>ACCOUNT SUSPENDED</span>
            {requestDate && <span className={styles.date}>· {requestDate.toUpperCase()}</span>}
          </div>
        </header>

        <div className={styles.content}>
          <section className={styles.notice} aria-labelledby="suspended-title">
            <div className={styles.alertIcon}>
              <ShieldAlert size={30} strokeWidth={1.8} aria-hidden="true" />
            </div>

            <p className={styles.eyebrow}>RIENG RADIO · SERVICE NOTICE</p>
            <h1 id="suspended-title">Your account has been suspended.</h1>
            <p className={styles.summary}>
              The RIENG Radio server has been suspended by TrueHost because the server hosting payment is outstanding.
            </p>

            <div className={styles.reason}>
              <span>REASON FOR SUSPENSION</span>
              <strong>Outstanding server payment</strong>
              <p>The hosting invoice for the RIENG Radio server has not yet been settled.</p>
            </div>

            <div className={styles.restore}>
              <h2>Restore your service</h2>
              <p>
                Sign in to your TrueHost Client Area, open the unpaid server invoice, and complete payment directly with TrueHost.
              </p>
              <a className={styles.button} href={TRUEHOST_CLIENT_AREA} target="_blank" rel="noopener noreferrer">
                Go to TrueHost Client Area
                <ArrowUpRight size={19} aria-hidden="true" />
              </a>
              <p className={styles.helper}>
                Payment is handled on TrueHost’s website. This page does not collect payment or request M-Pesa details.
              </p>
            </div>
          </section>

          <footer className={styles.footer}>
            <span>RIENG RADIO</span>
            <span className={styles.footerDivider}>/</span>
            <span>Hosting provided by <strong>TrueHost</strong></span>
          </footer>
        </div>
      </div>
    </main>
  )
}
