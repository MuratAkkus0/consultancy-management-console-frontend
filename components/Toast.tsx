"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "warning" | "info";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
  action?: ToastAction;
}

const TOAST_DURATION = 4000;
// A toast with a button stays longer so the user has time to use it.
const ACTION_TOAST_DURATION = 10000;

let toasts: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<(items: ToastItem[]) => void>();

function publish() {
  for (const l of listeners) l([...toasts]);
}

export function toast(type: ToastType, message: string, action?: ToastAction) {
  const item: ToastItem = { id: nextId++, type, message, action };
  toasts = [...toasts, item];
  publish();
  window.setTimeout(() => dismiss(item.id), action ? ACTION_TOAST_DURATION : TOAST_DURATION);
}

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  publish();
}

const TYPE_CONFIG: Record<
  ToastType,
  { icon: typeof Info; box: string; iconColor: string }
> = {
  success: { icon: CheckCircle2, box: "bg-white border-green-200", iconColor: "text-green-500" },
  error: { icon: XCircle, box: "bg-white border-red-200", iconColor: "text-red-500" },
  warning: { icon: AlertTriangle, box: "bg-white border-amber-200", iconColor: "text-amber-500" },
  info: { icon: Info, box: "bg-white border-blue-200", iconColor: "text-blue-500" },
};

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>(() => [...toasts]);

  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  return (
    <div className="fixed top-4 left-4 z-[200] flex flex-col gap-2 max-w-sm pointer-events-none">
      {items.map((item) => {
        const cfg = TYPE_CONFIG[item.type];
        const Icon = cfg.icon;
        return (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border shadow-lg px-4 py-3 animate-[toast-in_.25s_ease-out] ${cfg.box}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-800 leading-snug break-words">{item.message}</p>
              {item.action && (
                <button
                  type="button"
                  onClick={() => {
                    dismiss(item.id);
                    item.action?.onClick();
                  }}
                  className="mt-2 text-sm font-medium text-primary-dark hover:text-brand-700 underline"
                >
                  {item.action.label}
                </button>
              )}
            </div>
            <button
              onClick={() => dismiss(item.id)}
              className="p-0.5 hover:bg-gray-100 rounded-md text-gray-400 hover:text-gray-600"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
