export default function ReservaModuloHeader({ icone, titulo, subtitulo, badge = null }) {
  return (
    <div className="flex items-center gap-3 mb-2 border-b pb-4">
      <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
        <i className={`fas ${icone} text-xl`}></i>
      </div>
      <div className="min-w-0">
        <h2 className="text-xl font-semibold text-slate-800">{titulo}</h2>
        {subtitulo && <p className="text-xs text-slate-500 mt-0.5">{subtitulo}</p>}
      </div>
      {badge && <div className="ml-auto shrink-0">{badge}</div>}
    </div>
  );
}
