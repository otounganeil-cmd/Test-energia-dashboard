import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <h2 className="font-display text-lg font-semibold">Page introuvable</h2>
      <p className="mt-2 text-[13px] text-muted">Cette page n’existe pas dans la plateforme.</p>
      <Link href="/" className="btn-primary mt-5">Retour à la vue exécutive</Link>
    </div>
  );
}
