const FALLBACK_LOGO = '/logo.jpg';

export function obterLogoSrc(branding) {
  return branding?.logoData || FALLBACK_LOGO;
}

export function aplicarEmpresaBranding(branding) {
  if (!branding) return;

  const root = document.documentElement;
  const corPrimaria = branding.corPrimaria || '#4f46e5';
  const corSecundaria = branding.corSecundaria || '#312e81';

  root.style.setProperty('--cor-primaria', corPrimaria);
  root.style.setProperty('--cor-secundaria', corSecundaria);

  document.body.dataset.temaEmpresa = branding.tema === 'dark' ? 'dark' : 'light';

  const faviconHref = branding.faviconData || branding.logoData;
  if (faviconHref) {
    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = faviconHref;
  }
}
