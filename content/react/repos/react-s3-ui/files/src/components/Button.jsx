/** A button. While `loading` it is disabled, marked busy and shows a working label instead of its children. */
export default function Button({ variant = 'primary', loading = false, disabled = false, children, ref, ...rest }) {
  return (
    <button
      ref={ref}
      type="button"
      data-variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? 'Working…' : children}
    </button>
  );
}
