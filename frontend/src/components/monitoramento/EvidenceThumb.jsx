import { useEffect, useState } from 'react';

function toProxyUrl(url) {
  if (!url) return null;
  if (url.startsWith('/api/')) return url.replace('/api/', '/world-api/');
  return url;
}

export default function EvidenceThumb({ url, alt, onClick }) {
  const [src, setSrc] = useState(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    let objectUrl = null;
    const proxyUrl = toProxyUrl(url);
    const token = localStorage.getItem('token');

    if (!proxyUrl || !token) {
      setErro(true);
      return undefined;
    }

    fetch(proxyUrl, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (!res.ok) throw new Error('falha');
        return res.blob();
      })
      .then((blob) => {
        if (!ativo) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (ativo) setErro(true);
      });

    return () => {
      ativo = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  if (erro) {
    return (
      <button type="button" className="mon-evidence-thumb mon-evidence-thumb--error" onClick={onClick}>
        <i className="fas fa-image" />
      </button>
    );
  }

  if (!src) {
    return <div className="mon-evidence-thumb mon-evidence-thumb--loading" />;
  }

  return (
    <button type="button" className="mon-evidence-thumb" onClick={onClick}>
      <img src={src} alt={alt || 'Evidência'} />
    </button>
  );
}

export function collectEvidenceUrls(evidence) {
  if (!evidence) return [];
  if (Array.isArray(evidence.photo_urls)) return evidence.photo_urls.filter(Boolean);
  if (evidence.photo_url) return [evidence.photo_url];
  return [];
}
