/**
 * Logo dell'agenzia in testata. Il logo è un file in public/ (percorso che inizia con
 * "/"); senza logo si mostra il nome in maiuscoletto, così la pagina resta pulita.
 */
export function LogoAgenzia({
  nome,
  logo,
  className = "h-8",
}: {
  nome: string;
  logo?: string;
  className?: string;
}) {
  if (logo) {
    // Un SVG piccolo e statico: next/image non serve.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt={nome} className={`w-auto ${className}`} />;
  }
  return (
    <span className="truncate text-[13px] font-bold tracking-wide text-testo-etichetta">
      {nome.toUpperCase()}
    </span>
  );
}
