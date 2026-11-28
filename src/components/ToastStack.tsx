import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastStack() {
  const { toasts } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-lg text-sm ${
            toast.tone === 'error'
              ? 'bg-[#FBF1F3] border-[#EFCAD3] text-[#8E2A41]'
              : toast.tone === 'info'
                ? 'bg-white border-[#E7E2DA] text-[#18211C]'
                : 'bg-[#1F4E3D] border-[#173D2F] text-white'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : toast.tone === 'info' ? (
            <Info className="w-4 h-4 shrink-0 text-[#1F4E3D]" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span className="leading-snug">{toast.text}</span>
        </div>
      ))}
    </div>
  );
}
