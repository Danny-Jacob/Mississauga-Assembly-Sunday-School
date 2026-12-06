import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useId,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  CircleAlert,
  Info,
  X,
  Sprout,
  TriangleAlert,
} from "lucide-react";
type Tone = "success" | "error" | "warning" | "info";
const ToastContext = createContext<(message: string, tone?: Tone) => void>(
  () => {},
);
export function Toasts({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<
    { id: number; text: string; tone: Tone }[]
  >([]);
  const serial = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const say = useCallback((text: string, tone: Tone = "success") => {
    const id = ++serial.current;
    setMessages((m) => [...m.slice(-2), { id, text, tone }]);
    timers.current.push(
      window.setTimeout(
        () => setMessages((m) => m.filter((x) => x.id !== id)),
        6500,
      ),
    );
  }, []);
  return (
    <ToastContext.Provider value={say}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {messages.map((m) => {
          const Icon = {
            success: CheckCircle2,
            error: CircleAlert,
            warning: TriangleAlert,
            info: Info,
          }[m.tone];
          return (
            <div className={"toast " + m.tone} key={m.id}>
              <Icon size={20} />
              <span>{m.text}</span>
              <button
                className="icon-btn"
                aria-label="Dismiss notification"
                onClick={() =>
                  setMessages((x) => x.filter((a) => a.id !== m.id))
                }
              >
                <X size={17} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="pulse" /> Opening the page…
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Sprout aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
export function Problem({
  error,
  retry,
}: {
  error: Error;
  retry?: () => void;
}) {
  return (
    <div className="problem" role="alert">
      <CircleAlert aria-hidden="true" />
      <div>
        <strong>{error.message}</strong>
        {retry && (
          <button className="text-btn" onClick={retry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    const prior = document.activeElement as HTMLElement | null;
    d?.showModal();
    return () => {
      d?.close();
      prior?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="row spread">
        <h2 id={id}>{title}</h2>
        <button
          className="btn quiet small"
          type="button"
          aria-label="Back"
          onClick={onClose}
        >
          Back
        </button>
      </div>
      {children}
    </dialog>
  );
}
