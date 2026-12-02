export default function Loading() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-6xl items-center justify-center px-4">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#059669] border-t-transparent" />
        Yükleniyor...
      </div>
    </div>
  );
}
