export default function ReservaErroBanner({ erro }) {
  if (!erro) return null;

  return (
    <div className="mt-4 p-3 rounded-lg bg-rose-50 text-rose-700 text-sm border border-rose-100">
      <i className="fas fa-exclamation-circle mr-2"></i>{erro}
    </div>
  );
}
